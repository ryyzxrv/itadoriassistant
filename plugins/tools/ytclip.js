/**
 * Name     : YouTube Clip Cutter (ytclip)
 * Author   : Itadori (Adaptasi dari JoooTzyh / Lulli Bot)
 * Adaptasi : Itadori (ESM)
 * Note     : kalo eror fix sendri
 *
 * Created by Itadori ✨
 * Do not remove this watermark!
 */

import ffmpegStatic from "ffmpeg-static";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
	access,
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	stat
} from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const execFileAsync = promisify(execFile);
const activeChats = new Set();
let ytDlpClientPromise = null;

const pluginConfig = {
	name: "ytclip",
	alias: ["clipyt"],
	category: "tools",
	description: "Potong bagian video YouTube berdasarkan rentang waktu (maks. 60 detik)",
	usage: ".ytclip <url> <mulai> <selesai>",
	example: ".ytclip https://youtu.be/xxxxx 22:00 22:20",
	isOwner: false,
	isPremium: false,
	isGroup: false,
	isPrivate: false,
	cooldown: 5,
	energi: 0,
	isEnabled: true
};

function parseTimeToSeconds(input) {
	const parts = String(input).trim().split(":");
	if (!parts.length || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
	const nums = parts.map(Number);
	if (nums.length === 1) return nums[0];
	if (nums.length === 2) {
		const [min, sec] = nums;
		return sec > 59 ? null : min * 60 + sec;
	}
	const [hr, min, sec] = nums;
	return min > 59 || sec > 59 ? null : hr * 3600 + min * 60 + sec;
}

function formatSeconds(totalSec) {
	const s = Math.max(0, Math.floor(totalSec));
	const hr = Math.floor(s / 3600);
	const min = Math.floor((s % 3600) / 60);
	const sec = s % 60;
	return hr
		? `${hr}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
		: `${min}:${String(sec).padStart(2, "0")}`;
}

async function isExecutableFile(filePath) {
	if (!filePath) return false;
	try {
		const info = await stat(filePath);
		if (!info.isFile()) return false;
		await access(filePath, fsConstants.X_OK);
		return true;
	} catch {
		return false;
	}
}

async function resolveBinaryPath(rawPath) {
	if (typeof rawPath !== "string" || !rawPath.trim()) return null;
	let candidate = rawPath.trim();
	try {
		const info = await stat(candidate);
		if (info.isDirectory()) {
			candidate = path.join(candidate, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
		}
	} catch {}
	return (await isExecutableFile(candidate)) ? candidate : null;
}

async function verifyFfmpeg(binPath) {
	await execFileAsync(binPath, ["-hide_banner", "-version"], {
		timeout: 15000,
		windowsHide: true,
		maxBuffer: 2097152
	});
	await execFileAsync(
		binPath,
		["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=32x32:d=0.2", "-frames:v", "1", "-f", "null", "-"],
		{
			timeout: 20000,
			windowsHide: true,
			maxBuffer: 2097152
		}
	);
}

async function getFfmpegLocationDir(binPath) {
	const dir = path.dirname(binPath);
	const probeName = process.platform === "win32" ? "ffprobe.exe" : "ffprobe";
	const hasProbe = await isExecutableFile(path.join(dir, probeName));
	return hasProbe ? dir : binPath;
}

async function findYtDlpBinary() {
	const candidates = [
		process.env.YTDLP_PATH?.trim(),
		"/usr/local/bin/yt-dlp",
		"/usr/bin/yt-dlp",
		"/bin/yt-dlp"
	].filter(Boolean);

	for (const c of [...new Set(candidates)]) {
		if (await isExecutableFile(c)) return c;
	}

	try {
		await execFileAsync("yt-dlp", ["--version"], { timeout: 8000 });
		return "yt-dlp";
	} catch {
		return null;
	}
}

async function getYtDlpClient() {
	if (!ytDlpClientPromise) {
		ytDlpClientPromise = (async () => {
			const bin = await findYtDlpBinary();
			const mod = await import("youtube-dl-exec").catch(() => null);

			if (mod) {
				if (bin && typeof mod.create === "function") {
					return { mode: "wrapper", fn: mod.create(bin), bin };
				}
				const fn = mod.default || mod;
				if (typeof fn === "function") {
					return { mode: "wrapper", fn, bin };
				}
			}

			if (bin) {
				return { mode: "cli", bin };
			}

			throw new Error(
				"Tidak ada yt-dlp yang tersedia. Pasang binary `yt-dlp` di container atau install `npm i youtube-dl-exec`."
			);
		})();
	}
	return ytDlpClientPromise;
}

function toYtDlpFlags(flags = {}) {
	const args = [];
	for (const [key, val] of Object.entries(flags)) {
		if (val === false || val === undefined || val === null) continue;
		const flag = `--${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
		if (val === true) {
			args.push(flag);
		} else {
			args.push(flag, String(val));
		}
	}
	return args;
}

async function runYtDlp(url, flags, timeoutMs = 360000) {
	const client = await getYtDlpClient();
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	try {
		if (client.mode === "wrapper") {
			try {
				const res = await client.fn(url, flags, {
					signal: controller.signal,
					windowsHide: true,
					maxBuffer: 25 * 1024 * 1024
				});
				if (typeof res === "string") return res.trim();
				return JSON.stringify(res);
			} catch (err) {
				if (err?.name === "AbortError") {
					const timeoutErr = new Error(`yt-dlp timeout setelah ${Math.round(timeoutMs / 1000)} detik.`);
					timeoutErr.ytDlpStderr = err?.stderr || "";
					throw timeoutErr;
				}
				if (!client.bin) throw err;
			}
		}

		const args = [url, ...toYtDlpFlags(flags)];
		const { stdout, stderr } = await execFileAsync(client.bin, args, {
			timeout: timeoutMs,
			windowsHide: true,
			maxBuffer: 25 * 1024 * 1024
		});
		if (stderr && !stdout) {
			const e = new Error(stderr.trim());
			e.ytDlpStderr = stderr;
			throw e;
		}
		return String(stdout || "").trim();
	} catch (err) {
		if (err?.name === "AbortError") {
			const timeoutErr = new Error(`yt-dlp timeout setelah ${Math.round(timeoutMs / 1000)} detik.`);
			timeoutErr.ytDlpStderr = err?.stderr || "";
			throw timeoutErr;
		}
		err.ytDlpStderr = err?.ytDlpStderr || err?.stderr || "";
		err.ytDlpStdout = err?.ytDlpStdout || err?.stdout || "";
		throw err;
	} finally {
		clearTimeout(timer);
	}
}

function formatErrorLog(err) {
	const rawErr = String(err?.ytDlpStderr || err?.stderr || "").trim();
	const rawOut = String(err?.ytDlpStdout || err?.stdout || "").trim();
	const combined = rawErr || rawOut;
	if (combined) {
		return combined
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter(Boolean)
			.slice(-8)
			.join("\n")
			.slice(-1000);
	}
	return String(err?.message || err || "Unknown error")
		.replace(/The command spawned as:[\s\S]*/i, "yt-dlp berhenti dengan exit code non-zero.")
		.slice(0, 1000);
}

function isFfmpegRelatedError(err) {
	const text = `${formatErrorLog(err)}\n${String(err?.message || "")}`.toLowerCase();
	return /ffmpeg/.test(text) || /ffprobe/.test(text) || /segmentation fault|sigsegv|signal 11/.test(text);
}

async function findOutputVideo(dir) {
	const files = (await readdir(dir))
		.filter((name) => /\.(mp4|mkv|webm|mov)$/i.test(name))
		.map((name) => path.join(dir, name));
	return files.find((f) => f.toLowerCase().endsWith(".mp4")) || files[0] || null;
}

function isValidYoutubeUrl(rawUrl) {
	let parsed;
	try {
		parsed = new URL(rawUrl);
	} catch {
		return false;
	}
	if (!["http:", "https:"].includes(parsed.protocol)) return false;
	const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
	return ["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host);
}

async function discoverFfmpegCandidates() {
	const list = [];
	const envCandidates = [];

	if (process.env.FFMPEG_PATH) envCandidates.push(process.env.FFMPEG_PATH.trim());
	envCandidates.push("/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/bin/ffmpeg", "/opt/bin/ffmpeg");

	const pathDirs = String(process.env.PATH || "").split(path.delimiter).filter(Boolean);
	for (const d of pathDirs) {
		envCandidates.push(path.join(d, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"));
	}

	for (const candidate of [...new Set(envCandidates)]) {
		if (await isExecutableFile(candidate)) {
			list.push({ path: candidate, source: "system/container" });
			break;
		}
	}

	const installerBin = await resolveBinaryPath(ffmpegInstaller?.path);
	if (installerBin && !list.some((item) => item.path === installerBin)) {
		list.push({ path: installerBin, source: "@ffmpeg-installer/ffmpeg" });
	}

	const staticBin = await resolveBinaryPath(ffmpegStatic);
	if (staticBin && !list.some((item) => item.path === staticBin)) {
		list.push({ path: staticBin, source: "ffmpeg-static" });
	}

	return list;
}

function classifyFriendlyError(logText) {
	const lower = logText.toLowerCase();
	if (/ffmpeg exited with code -11|segmentation fault|sigsegv|signal 11/.test(lower)) {
		return "FFmpeg crash (SIGSEGV). Binary FFmpeg crash saat memproses video.";
	}
	if (/sign in to confirm|confirm you're not a bot|bot detection/.test(lower)) {
		return "YouTube meminta verifikasi/login untuk video ini.";
	}
	if (/nsig extraction|signature extraction|javascript runtime|challenge solving/.test(lower)) {
		return "yt-dlp gagal memproses player YouTube. Perbarui yt-dlp dan runtime JavaScript yang dibutuhkan.";
	}
	if (/http error 403|403 forbidden/.test(lower)) {
		return "YouTube menolak akses video (HTTP 403).";
	}
	if (/private video|video is private/.test(lower)) {
		return "Video bersifat privat atau akun bot tidak memiliki akses.";
	}
	if (/video unavailable|this video is unavailable/.test(lower)) {
		return "Video tidak tersedia, dihapus, atau dibatasi wilayah.";
	}
	return logText || "Penyebab tidak terbaca. Periksa log console bot.";
}

async function handler(m, extra = {}) {
	const sock = extra.sock || extra.conn || m.conn || globalThis.conn || globalThis.sock;
	const reply = extra.reply || ((t) => m.reply(t));
	const chatId = m.chat;

	if (activeChats.has(chatId)) {
		return reply("✗ Masih ada proses ytclip yang berjalan di chat ini. Tunggu sampai selesai.");
	}

	const rawInput = String(m.text || m.body || extra.text || "").trim();
	const cleaned = rawInput
		.replace(/^(?:[.!/#])?ytclip\b/i, "")
		.replace(/^(?:[.!/#])?clipyt\b/i, "")
		.trim();
	const args = cleaned.split(/\s+/).filter(Boolean);

	if (args.length < 3) {
		return reply("✗ Format salah!\nContoh: *.ytclip https://youtu.be/xxxxx 22:00 22:20*");
	}

	const [url, startStr, endStr] = args;
	if (!isValidYoutubeUrl(url)) {
		return reply("✗ URL harus berupa link YouTube yang valid.");
	}

	const startSec = parseTimeToSeconds(startStr);
	const endSec = parseTimeToSeconds(endStr);
	if (startSec === null || endSec === null || endSec <= startSec) {
		return reply("✗ Waktu tidak valid. Contoh: *.ytclip URL 22:00 22:20*");
	}

	const durationSec = endSec - startSec;
	if (durationSec > 60) {
		return reply("✗ Durasi klip maksimal 60 detik.");
	}

	let workDir;
	activeChats.add(chatId);

	try {
		await reply("⏳ Sedang mengambil dan memotong video YouTube...");

		const candidates = await discoverFfmpegCandidates();
		const healthyBins = [];
		const failedChecks = [];

		for (const bin of candidates) {
			try {
				await verifyFfmpeg(bin.path);
				healthyBins.push(bin);
			} catch (err) {
				failedChecks.push(`${bin.source}: ${err?.message || err}`);
			}
		}

		if (!healthyBins.length) {
			const detail = failedChecks.join("\n").slice(0, 700);
			throw new Error(
				"Tidak ada binary FFmpeg yang lolos tes dasar.\n" +
					(detail || "Binary FFmpeg sistem dan package tidak ditemukan.") +
					"\n\nPasang FFmpeg sistem/container yang kompatibel, lalu set FFMPEG_PATH ke lokasi binary tersebut."
			);
		}

		const metaRaw = await runYtDlp(
			url,
			{
				dumpSingleJson: true,
				skipDownload: true,
				noWarnings: true,
				noPlaylist: true,
				quiet: true
			},
			60000
		);

		let meta;
		try {
			meta = JSON.parse(metaRaw);
		} catch {
			throw new Error("Metadata video YouTube tidak dapat dibaca.");
		}

		if (meta.is_live) {
			throw new Error("Live stream yang masih berlangsung belum didukung. Gunakan replay/VOD.");
		}

		const totalDuration = Number(meta.duration);
		if (Number.isFinite(totalDuration) && endSec > totalDuration) {
			throw new Error(`Rentang waktu melewati durasi video (${formatSeconds(totalDuration)}).`);
		}

		workDir = await mkdtemp(path.join(tmpdir(), "Itadori-ytclip-"));
		const ffmpegErrors = [];
		let outputFile = null;

		for (let i = 0; i < healthyBins.length; i++) {
			const bin = healthyBins[i];
			const attemptDir = path.join(workDir, `attempt-${i + 1}`);
			await mkdir(attemptDir, { recursive: true });

			try {
				const ffmpegLoc = await getFfmpegLocationDir(bin.path);
				const outTemplate = path.join(attemptDir, "clip.%(ext)s");
				console.log(`[ytclip] Using FFmpeg ${bin.source}: ${bin.path}`);

				await runYtDlp(
					url,
					{
						noWarnings: true,
						quiet: true,
						noProgress: true,
						noPlaylist: true,
						downloadSections: `*${startStr}-${endStr}`,
						format: "bv*[ext=mp4][height<=720]+ba[ext=m4a]/b[ext=mp4][height<=720]/b[height<=720]",
						mergeOutputFormat: "mp4",
						ffmpegLocation: ffmpegLoc,
						output: outTemplate
					},
					360000
				);

				outputFile = await findOutputVideo(attemptDir);
				if (!outputFile) {
					throw new Error("File hasil potongan tidak ditemukan setelah yt-dlp selesai.");
				}

				const fileInfo = await stat(outputFile);
				if (!fileInfo.size) throw new Error("Hasil potongan kosong.");
				if (fileInfo.size > 67108864) {
					throw new Error("Ukuran hasil melebihi batas 64 MB. Coba rentang waktu lebih pendek.");
				}
				break;
			} catch (err) {
				const logStr = formatErrorLog(err);
				console.error(`[ytclip] FFmpeg attempt failed (${bin.source}):`, {
					binary: bin.path,
					message: err?.message,
					stderr: err?.ytDlpStderr || err?.stderr
				});
				if (isFfmpegRelatedError(err)) {
					ffmpegErrors.push(`${bin.source}: ${logStr}`);
					continue;
				}
				throw err;
			}
		}

		if (!outputFile) {
			throw new Error(
				"Semua binary FFmpeg yang lolos tes dasar gagal memotong video.\n" +
					ffmpegErrors.join("\n\n").slice(0, 900) +
					"\n\nGunakan FFmpeg sistem dari image/container Pterodactyl. Binary npm di environment ini tidak stabil."
			);
		}

		const videoBuffer = await readFile(outputFile);
		const caption =
			`🎬 *${String(meta.title || "YouTube Clip").slice(0, 180)}*\n\n` +
			`⏱️ Durasi Klip: ${formatSeconds(durationSec)}\n` +
			`✂️ Rentang: ${formatSeconds(startSec)} – ${formatSeconds(endSec)}`;

		await sock.sendMessage(
			chatId,
			{
				video: videoBuffer,
				mimetype: "video/mp4",
				fileName: "ytclip.mp4",
				caption
			},
			{ quoted: m }
		);
	} catch (err) {
		console.error("[ytclip] Final error:", err);
		const logDetail = formatErrorLog(err);
		const friendly = classifyFriendlyError(logDetail);
		return reply(
			`✗ Gagal membuat klip.\n\n${friendly}` +
				(logDetail ? `\n\nLog:\n${logDetail.slice(0, 850)}` : "")
		);
	} finally {
		activeChats.delete(chatId);
		if (workDir) {
			await rm(workDir, { recursive: true, force: true }).catch(() => {});
		}
	}
}

export { pluginConfig as config, handler };
export default handler;