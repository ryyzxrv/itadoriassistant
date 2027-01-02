/**
———–·「 Information 」·–———
✧ bot name: Itadori Assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import axios from "axios";
import config from "../../../config.js";
import { logger } from "../core/logger.js";

const execFileAsync = promisify(execFile);
const STATE_FILE = path.join(process.cwd(), "database", "git-update.json");
const DEFAULT_REPO_URL = "https://github.com/ryyzxrv/itadoriassistant";
const MAX_ZIP_BYTES = 100 * 1024 * 1024;

let sockInstance = null;
let autoTimer = null;
let startTimer = null;
let busy = false;
let state = loadState();

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) || {};
    }
  } catch {}
  return {};
}

function saveState(patch = {}) {
  state = { ...state, ...patch };
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch (e) {
    logger.warn("GitUpdate", `gagal simpan status: ${e.message}`);
  }
}

function cfg() {
  const c = config.gitUpdate || {};
  const minutes = Number(c.intervalMinutes);
  return {
    enabled: c.enabled !== false,
    auto: state.auto ?? (c.auto !== false),
    remote: c.remote || "origin",
    branch: c.branch || "main",
    intervalMinutes:
      Number.isFinite(minutes) && minutes >= 1 ? Math.min(minutes, 1440) : 30,
    checkOnStart: c.checkOnStart !== false,
    restart: c.restart !== false,
    repoUrl: c.repoUrl || DEFAULT_REPO_URL,
  };
}

async function runGit(args, timeout = 30000) {
  const { stdout } = await execFileAsync("git", args, {
    cwd: process.cwd(),
    timeout,
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true,
  });
  return String(stdout || "").trim();
}

async function isGitRepo() {
  try {
    return (await runGit(["rev-parse", "--is-inside-work-tree"], 8000)) === "true";
  } catch {
    return false;
  }
}

async function isDirty() {
  const out = await runGit(["status", "--porcelain", "--untracked-files=no"], 10000);
  return out.length > 0;
}

function parseRepo(url) {
  if (!url) return null;
  const m = String(url)
    .trim()
    .match(/github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?$/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2] };
}

async function getRepoInfo() {
  const c = cfg();
  let repo = null;
  try {
    repo = parseRepo(await runGit(["remote", "get-url", c.remote], 8000));
  } catch {}
  return repo || parseRepo(c.repoUrl);
}

function ownerJid() {
  const list = config.owner?.number || [];
  for (const num of list) {
    const digits = String(num || "").replace(/\D/g, "");
    if (digits) return `${digits}@s.whatsapp.net`;
  }
  return null;
}

export async function notifyOwner(text) {
  const jid = ownerJid();
  if (!jid || !sockInstance) return false;
  try {
    await sockInstance.sendMessage(jid, { text });
    return true;
  } catch (e) {
    logger.warn("GitUpdate", `gagal kirim pesan owner: ${e.message}`);
    return false;
  }
}

async function fetchRemoteCommitGithub(repo, branch) {
  const res = await axios.get(
    `https://api.github.com/repos/${repo.owner}/${repo.repo}/commits/${encodeURIComponent(branch)}`,
    {
      timeout: 15000,
      headers: {
        "User-Agent": "Itadori-Assistant",
        Accept: "application/vnd.github+json",
      },
    },
  );
  return {
    sha: res.data?.sha || "",
    subject: String(res.data?.commit?.message || "").split("\n")[0],
  };
}

async function checkGit(repo) {
  const { remote, branch } = cfg();
  await runGit(["fetch", remote, branch], 60000);
  const local = await runGit(["rev-parse", "HEAD"], 10000);
  const remoteSha = await runGit(["rev-parse", `${remote}/${branch}`], 10000);
  const counts = await runGit(
    ["rev-list", "--left-right", "--count", `HEAD...${remote}/${branch}`],
    15000,
  );
  const [ahead = 0, behind = 0] = counts.split(/\s+/).map((n) => Number(n) || 0);
  const subject = await runGit(
    ["log", "-1", "--pretty=%s", `${remote}/${branch}`],
    10000,
  ).catch(() => "");
  return {
    ok: true,
    mode: "git",
    available: behind > 0,
    behind,
    ahead,
    dirty: await isDirty(),
    localCommit: local.slice(0, 7),
    remoteCommit: remoteSha.slice(0, 7),
    localSha: local,
    remoteSha,
    subject,
    repo,
  };
}

async function checkZip(repo, branch) {
  const remoteInfo = await fetchRemoteCommitGithub(repo, branch);
  const installed = state.installedSha || "";
  return {
    ok: true,
    mode: "zip",
    available: Boolean(installed) && installed !== remoteInfo.sha,
    behind: installed && installed !== remoteInfo.sha ? 1 : 0,
    ahead: 0,
    dirty: false,
    localCommit: installed ? installed.slice(0, 7) : "-",
    remoteCommit: remoteInfo.sha.slice(0, 7),
    localSha: installed,
    remoteSha: remoteInfo.sha,
    subject: remoteInfo.subject,
    repo,
  };
}

export async function checkForUpdate() {
  if (!cfg().enabled) {
    return { ok: false, available: false, error: "Auto update dimatikan di config." };
  }
  const c = cfg();
  const repo = await getRepoInfo();
  if (await isGitRepo()) {
    return await checkGit(repo);
  }
  if (!repo) {
    return {
      ok: false,
      available: false,
      mode: "zip",
      error: "Repo GitHub tidak bisa dibaca dari git remote maupun config.",
    };
  }
  return await checkZip(repo, c.branch);
}

async function applyGitUpdate() {
  const c = cfg();
  if (await isDirty()) {
    throw new Error(
      "Ada file yang belum di-commit. Commit atau simpan dulu perubahannya, lalu coba lagi.",
    );
  }
  const before = await runGit(["rev-parse", "HEAD"], 10000);
  await runGit(["pull", "--ff-only", c.remote, c.branch], 120000);
  const after = await runGit(["rev-parse", "HEAD"], 10000);
  const changed = await runGit(["diff", "--name-only", before, after], 15000).catch(
    () => "",
  );
  const subject = await runGit(["log", "-1", "--pretty=%s", after], 10000).catch(
    () => "",
  );
  return {
    updated: before !== after,
    mode: "git",
    commit: after.slice(0, 7),
    subject,
    before: before.slice(0, 7),
    needsInstall: changed.split(/\s+/).includes("package.json"),
  };
}

async function applyZipUpdate(repo, branch) {
  const url = `https://github.com/${repo.owner}/${repo.repo}/archive/refs/heads/${encodeURIComponent(branch)}.zip`;
  const res = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 120000,
    maxContentLength: MAX_ZIP_BYTES,
    maxBodyLength: MAX_ZIP_BYTES,
    headers: { "User-Agent": "Itadori-Assistant" },
  });
  const { replaceFromZip } = await import("../../../plugins/owner/replacebot.js");
  const result = await replaceFromZip(Buffer.from(res.data));
  return {
    updated: true,
    mode: "zip",
    count: result.count,
    backup: result.backup,
    needsInstall: false,
  };
}

export async function performUpdate({ force = false } = {}) {
  if (!cfg().enabled) {
    return { ok: false, updated: false, error: "Auto update dimatikan di config." };
  }
  if (busy) throw new Error("Update sedang berjalan. Tunggu sebentar.");
  busy = true;
  try {
    const c = cfg();
    const repo = await getRepoInfo();
    const gitMode = await isGitRepo();

    if (gitMode) {
      let info;
      try {
        info = await checkGit(repo);
      } catch (e) {
        throw new Error(`git gagal: ${String(e.stderr || e.message).slice(0, 300)}`);
      }
      if (!info.available && !force) {
        saveState({ lastCheck: new Date().toISOString() });
        return { ok: true, updated: false, ...info };
      }
      const result = await applyGitUpdate();
      saveState({
        lastCheck: new Date().toISOString(),
        lastUpdate: result.updated ? new Date().toISOString() : state.lastUpdate,
        lastCommit: result.commit,
        lastSubject: result.subject,
        installedSha: undefined,
        lastResult: result.updated ? "updated" : "up-to-date",
      });
      return { ok: true, ...info, ...result };
    }

    if (!repo) {
      throw new Error("Repo GitHub tidak bisa dibaca untuk mode zip.");
    }
    const remoteInfo = await fetchRemoteCommitGithub(repo, c.branch);
    const installed = state.installedSha || "";
    if (!force && (!installed || installed === remoteInfo.sha)) {
      if (!installed) {
        saveState({
          lastCheck: new Date().toISOString(),
          installedSha: remoteInfo.sha,
          lastCommit: remoteInfo.sha.slice(0, 7),
          lastSubject: remoteInfo.subject,
        });
      } else {
        saveState({ lastCheck: new Date().toISOString() });
      }
      return {
        ok: true,
        updated: false,
        mode: "zip",
        available: false,
        baseline: !installed,
        commit: (installed || remoteInfo.sha).slice(0, 7),
        remoteCommit: remoteInfo.sha.slice(0, 7),
        subject: remoteInfo.subject,
        repo,
      };
    }
    const result = await applyZipUpdate(repo, c.branch);
    saveState({
      lastCheck: new Date().toISOString(),
      lastUpdate: new Date().toISOString(),
      lastCommit: remoteInfo.sha.slice(0, 7),
      lastSubject: remoteInfo.subject,
      installedSha: remoteInfo.sha,
      lastResult: "updated",
    });
    return {
      ok: true,
      ...result,
      available: true,
      commit: remoteInfo.sha.slice(0, 7),
      remoteCommit: remoteInfo.sha.slice(0, 7),
      subject: remoteInfo.subject,
      repo,
    };
  } finally {
    busy = false;
  }
}

export function describeResult(r) {
  if (!r) return "-";
  if (r.error) return `❌ ${r.error}`;
  const mode = r.mode === "zip" ? "zip (replacebot)" : "git";
  if (r.updated) {
    const lines = [
      "✅ *ᴜᴘᴅᴀᴛᴇ ʙᴇʀʜᴀsɪʟ*",
      "",
      `» Mode   : ${mode}`,
      `» Commit : ${r.commit || "-"}`,
      r.subject ? `» Pesan  : ${r.subject}` : "",
      r.count ? `» File   : ${r.count} diganti` : "",
      r.backup ? `» Backup : ${r.backup}` : "",
      r.needsInstall ? "» ⚠️ package.json berubah, jalankan `npm install`." : "",
    ];
    return lines.filter(Boolean).join("\n");
  }
  if (r.baseline) {
    return `✅ Mode zip siap. Baseline commit disimpan: ${r.commit || "-"}.`;
  }
  if (r.available === false && r.ok) {
    return `✅ Bot sudah paling baru (${r.localCommit || "-"}).`;
  }
  return `ℹ️ Tidak ada update.`;
}

function formatAvailable(r) {
  return (
    `🔔 *ᴜᴘᴅᴀᴛᴇ ᴛᴇʀsᴇᴅɪᴀ* 🔔\n\n` +
    `» Mode   : ${r.mode === "zip" ? "zip (replacebot)" : "git"}\n` +
    `» Sekarang: ${r.localCommit || "-"}\n` +
    `» Terbaru : ${r.remoteCommit || "-"}\n` +
    (r.subject ? `» Pesan  : ${r.subject}\n` : "") +
    `» Kurang : ${r.behind || 1} commit\n\n` +
    `> Update otomatis sedang diproses...`
  );
}

export function scheduleRestart(delayMs = 2500) {
  if (!process.env.SUPERVISED) return false;
  setTimeout(() => process.exit(42), delayMs);
  return true;
}

async function autoCheck() {
  try {
    const c = cfg();
    if (!c.enabled) return;
    const info = await checkForUpdate();
    saveState({ lastCheck: new Date().toISOString() });
    if (!info.ok || !info.available) return;
    if (info.mode === "git" && info.dirty) {
      logger.warn("GitUpdate", "update tersedia tapi working tree kotor, dilewati");
      return;
    }
    if (!c.auto) return;
    const update = await performUpdate();
    if (!update.updated) return;
    logger.success(
      "GitUpdate",
      `bot diperbarui ke ${update.commit || "?"} (${update.mode})`,
    );
    await notifyOwner(
      `${formatAvailable(info).replace("Update otomatis sedang diproses...", "Update berhasil diambil.")}\n\n${describeResult(update)}` +
        (c.restart
          ? process.env.SUPERVISED
            ? "\n\n> Bot akan restart otomatis..."
            : "\n\n> Restart manual: ketik .restart (bot tidak via start.js)."
          : "\n\n> Restart bot untuk memakai update."),
    );
    if (c.restart) scheduleRestart();
  } catch (e) {
    logger.warn("GitUpdate", `cek update gagal: ${String(e.message || e).slice(0, 200)}`);
  }
}

function scheduleAutoCheck() {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
  const c = cfg();
  if (!c.enabled) return;
  autoTimer = setInterval(autoCheck, c.intervalMinutes * 60 * 1000);
  if (autoTimer.unref) autoTimer.unref();
}

export function initGitUpdate(sock) {
  sockInstance = sock;
  stopGitUpdate();
  const c = cfg();
  if (!c.enabled) {
    logger.info("GitUpdate", "auto update dimatikan di config");
    return;
  }
  if (c.checkOnStart) {
    startTimer = setTimeout(autoCheck, 5000);
    if (startTimer.unref) startTimer.unref();
  }
  scheduleAutoCheck();
  logger.info(
    "GitUpdate",
    `aktif, cek tiap ${c.intervalMinutes} menit (branch ${c.branch}, auto=${c.auto ? "on" : "off"})`,
  );
}

export function stopGitUpdate() {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
  if (startTimer) {
    clearTimeout(startTimer);
    startTimer = null;
  }
}

export function setAutoUpdate(enabled) {
  saveState({ auto: Boolean(enabled) });
  if (sockInstance) scheduleAutoCheck();
  return cfg().auto;
}

export function getGitUpdateStatus() {
  const c = cfg();
  return {
    enabled: c.enabled,
    auto: c.auto,
    branch: c.branch,
    remote: c.remote,
    intervalMinutes: c.intervalMinutes,
    restart: c.restart,
    running: Boolean(autoTimer || startTimer) || busy,
    state,
  };
}

export { isGitRepo };
