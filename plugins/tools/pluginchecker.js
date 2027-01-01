/**
 * Name     : Plugin Health Checker
 * Author   : Itadori (ESM)
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";

const execFileAsync = promisify(execFile);

const pluginConfig = {
	name: "checkplugins",
	alias: ["plugintest", "auditplugin"],
	category: "owner",
	description: "Cek semua plugin (import/syntax, dan opsional dry-run handler)",
	usage: ".checkplugins [syntax|dry] [--force]",
	example: ".checkplugins syntax",
	isOwner: true,
	isPremium: false,
	isGroup: false,
	isPrivate: false,
	cooldown: 10,
	energi: 0,
	isEnabled: true
};

const PLUGINS_ROOT = path.resolve(process.cwd(), "plugins");

async function collectJsFiles(dir) {
	const entries = await readdir(dir, { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await collectJsFiles(full)));
		} else if (entry.isFile() && /\.(mjs|cjs|js)$/i.test(entry.name) && !entry.name.startsWith("_")) {
			files.push(full);
		}
	}
	return files.sort();
}

function createMockSock() {
	const noop = async () => ({ key: {} });
	return {
		sendMessage: noop,
		sendPresenceUpdate: noop,
		readMessages: noop,
		user: { id: "0@s.whatsapp.net" }
	};
}

function createMockMessage(chatId, senderId, isOwner) {
	return {
		chat: chatId,
		sender: senderId,
		from: chatId,
		key: { remoteJid: chatId, fromMe: false, id: "CHECK_MOCK" },
		text: "",
		body: "",
		args: [],
		prefix: ".",
		isOwner,
		isAdmin: false,
		isBotAdmin: false,
		reply: async () => {}
	};
}

function withTimeout(promise, ms, label) {
	let timer;
	const timeout = new Promise((_, reject) => {
		timer = setTimeout(() => reject(new Error(`Timeout ${ms}ms (${label})`)), ms);
	});
	return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function checkFile(filePath, mode, force, ctx) {
	const rel = path.relative(process.cwd(), filePath);
	const result = { file: rel, ok: true, stage: "import", error: null };

	// 1. Syntax check untuk .js / .mjs
	if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
		try {
			await execFileAsync(process.execPath, ["--check", filePath], { timeout: 10000 });
		} catch (err) {
			return {
				file: rel,
				ok: false,
				stage: "syntax",
				error: (err?.stderr || err?.message || "Syntax error").trim().split("\n")[0]
			};
		}
	}

	// 2. Dynamic import (menangkap missing dependency / top-level throw)
	let mod;
	try {
		const href = `${pathToFileURL(filePath).href}?t=${Date.now()}`;
		mod = await withTimeout(import(href), 15000, "import");
	} catch (err) {
		return {
			file: rel,
			ok: false,
			stage: "import",
			error: String(err?.message || err).split("\n")[0]
		};
	}

	const handler = mod?.handler || mod?.default;
	const config = mod?.config || mod?.pluginConfig || {};

	if (typeof handler !== "function") {
		return {
			file: rel,
			ok: false,
			stage: "export",
			error: "Tidak ada export handler/default berupa function"
		};
	}

	if (mode !== "dry") {
		return { ...result, stage: "ok" };
	}

	// 3. Dry-run (skip owner/destructive kecuali --force)
	const isOwnerPlugin = Boolean(config?.isOwner) || String(config?.category || "").toLowerCase() === "owner";
	if (isOwnerPlugin && !force) {
		return { file: rel, ok: true, stage: "skip-owner", error: null };
	}

	const mockM = createMockMessage(ctx.chatId, ctx.senderId, ctx.isOwner);
	try {
		await withTimeout(
			Promise.resolve(
				handler(mockM, {
					sock: ctx.sock,
					conn: ctx.sock,
					args: [],
					text: "",
					prefix: ".",
					reply: mockM.reply
				})
			),
			5000,
			"dry-run"
		);
		return { file: rel, ok: true, stage: "dry-ok", error: null };
	} catch (err) {
		return {
			file: rel,
			ok: false,
			stage: "dry-run",
			error: String(err?.message || err).split("\n")[0]
		};
	}
}

async function handler(m, extra = {}) {
	const sock = extra.sock || extra.conn || m.conn || globalThis.conn || globalThis.sock;
	const reply = extra.reply || ((t) => m.reply(t));

	if (m.isOwner === false) {
		return reply("Khusus owner.");
	}

	const rawArgs = Array.isArray(m.args) ? m.args : [];
	const force = rawArgs.includes("--force");
	const modeArg = rawArgs.find((a) => !a.startsWith("--"))?.toLowerCase();
	const mode = modeArg === "dry" ? "dry" : "syntax";

	let files;
	try {
		files = await collectJsFiles(PLUGINS_ROOT);
	} catch (err) {
		return reply(`Gagal baca folder plugins: ${err.message}`);
	}

	await reply(`⏳ Mengecek ${files.length} file plugin (mode: ${mode}${force ? ", --force" : ""})...`);

	const ctx = {
		sock: createMockSock(),
		chatId: m.chat,
		senderId: m.sender || m.chat,
		isOwner: Boolean(m.isOwner)
	};

	const failures = [];
	let passed = 0;
	let skipped = 0;

	for (const file of files) {
		const res = await checkFile(file, mode, force, ctx);
		if (res.ok) {
			if (res.stage === "skip-owner") skipped++;
			else passed++;
		} else {
			failures.push(res);
		}
	}

	const maxShow = 25;
	const failLines = failures
		.slice(0, maxShow)
		.map((f) => `• [${f.stage}] ${f.file}\n  ↳ ${f.error}`)
		.join("\n");

	const extraFail = failures.length > maxShow ? `\n...dan ${failures.length - maxShow} error lagi.` : "";

	const report =
		`📋 *Hasil Cek Plugin* (${mode})\n` +
		`• Total: ${files.length}\n` +
		`• OK: ${passed} | Skip: ${skipped} | Error: ${failures.length}\n` +
		(failures.length ? `\n*Daftar Error:*\n${failLines}${extraFail}` : "\nSemua lolos.");

	if (sock?.sendMessage && m.chat) {
		await sock.sendMessage(m.chat, { text: report }, { quoted: m });
	} else {
		await reply(report);
	}
}

export { pluginConfig as config, handler };
export default handler;