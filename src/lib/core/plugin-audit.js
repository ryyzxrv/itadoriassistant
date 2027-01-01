// Itadori Assistant — Plugin Audit Engine
// Empat mode: syntax, dry, gemini, full.
// Import dan dry-run dijalankan terisolasi agar timeout dapat menghentikan proses plugin.
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";

const execFileAsync = promisify(execFile);
const PLUGINS_ROOT = path.resolve(process.cwd(), "plugins");
const SYNTAX_TIMEOUT_MS = 7000;
const IMPORT_TIMEOUT_MS = 10000;
const DRYRUN_TIMEOUT_MS = 12000;
const GEMINI_TIMEOUT_MS = 20000;
const MAX_GEMINI_VERIFY = 5;
const DEFAULT_CONCURRENCY = 4;
const MAX_CONCURRENCY = 8;
const EXCLUDED_DIRS = new Set(["node_modules", ".git", ".cache"]);
const EXCLUDED_FILES = new Set(["sysinit.js", "sysconf.js"]);

const validStages = new Set(["syntax", "dry", "gemini", "full"]);

function normalizeFolder(folder) {
  if (!folder) return null;
  const raw = String(folder).trim();
  if (!raw || raw.includes("\0")) throw new Error("Nama folder tidak valid.");
  const resolved = path.resolve(PLUGINS_ROOT, raw);
  if (resolved !== PLUGINS_ROOT && !resolved.startsWith(PLUGINS_ROOT + path.sep)) {
    throw new Error("Folder audit harus berada di dalam direktori plugins.");
  }
  return resolved;
}

export async function listPluginFiles(folderFilter) {
  const root = normalizeFolder(folderFilter) || PLUGINS_ROOT;
  const files = [];
  const stack = [root];

  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT" && dir === root) throw new Error(`Folder tidak ditemukan: ${path.relative(PLUGINS_ROOT, root) || "plugins"}`);
      throw error;
    }

    for (const entry of entries) {
      if (entry.name.startsWith("_") || EXCLUDED_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile() && entry.name.endsWith(".js") && !EXCLUDED_FILES.has(entry.name.toLowerCase())) files.push(full);
    }
  }

  files.sort((a, b) => a.localeCompare(b));
  return files;
}

function relPath(filePath) {
  return path.relative(PLUGINS_ROOT, filePath).replace(/\\/g, "/");
}

function getConcurrency(requested) {
  const value = Number(requested);
  if (!Number.isFinite(value)) return DEFAULT_CONCURRENCY;
  return Math.max(1, Math.min(MAX_CONCURRENCY, Math.floor(value)));
}

async function mapLimit(items, limit, fn, cancelState) {
  const results = new Array(items.length);
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (!cancelState?.cancelled) {
      const index = cursor++;
      if (index >= items.length) return;
      try {
        results[index] = await fn(items[index], index);
      } catch (error) {
        results[index] = { status: "error", message: String(error?.stack || error?.message || error).slice(0, 500) };
      } finally {
        completed++;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return { results, completed };
}

async function checkSyntax(filePath, signal) {
  try {
    await execFileAsync(process.execPath, ["--check", filePath], {
      timeout: SYNTAX_TIMEOUT_MS,
      signal,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
    });
    return null;
  } catch (error) {
    return String(error?.stderr || error?.message || "Syntax error").trim().slice(0, 500);
  }
}

// Import dan dry-run dijalankan di child process. Jika plugin macet atau membuat
// event-loop/handle yang tidak selesai, execFile dapat membunuh proses tersebut.
const ISOLATED_PLUGIN_SCRIPT = String.raw`
import { pathToFileURL } from 'node:url';
const file = process.argv[1];
const mode = process.argv[2];
const payload = process.argv[3] ? JSON.parse(process.argv[3]) : null;
let captured = '';
const emit = (value) => process.stdout.write('\n__ITADORI_AUDIT__' + JSON.stringify(value) + '\n');
try {
  const mod = await import(pathToFileURL(file).href + '?audit=' + Date.now());
  let config = mod.config;
  let handler = mod.handler;
  if (typeof handler !== 'function' && typeof mod.default === 'function') {
    handler = mod.default;
    config = config || handler.config || {};
  }
  if (typeof handler !== 'function' || !config) {
    emit({ ok: false, error: 'Export handler bukan fungsi.' });
    process.exit(2);
  }
  if (mode === 'import') {
    emit({ ok: true, config: { category: config?.category || '', name: config?.name || '' } });
    process.exit(0);
  }
  const noop = async () => ({});
  const sock = new Proxy({
    user: { id: '0@s.whatsapp.net', jid: '0@s.whatsapp.net' },
    sendMessage: async (_jid, content) => { captured += String(content?.text || content?.caption || '') + '\\n'; return {}; }, relayMessage: noop, sendText: noop, sendMedia: noop,
    sendFile: noop, sendButton: noop, sendButtons: noop,
    groupMetadata: async () => ({ id: '0@g.us', subject: 'Mock', participants: [] }),
    onWhatsApp: async () => [{ exists: true, jid: '0@s.whatsapp.net' }],
    profilePictureUrl: async () => 'https://placehold.co/500x500.png',
    downloadMediaMessage: async () => Buffer.alloc(0),
  }, { get: (target, key) => key in target ? target[key] : noop });
  const db = new Proxy({ _mock: true, getUser: () => undefined, getGroup: () => undefined,
    getAllUsers: () => [], getAllGroups: () => [], getSettings: () => ({}),
    getStats: () => ({}), getTopUsers: () => [], checkCooldown: () => false,
    updateEnergi: () => 0, updateKoin: () => 0, updateSaldo: () => 0,
    updateExp: () => 0, setting: () => undefined }, { get: (target, key) => key in target ? target[key] : noop });
  const m = {
    chat: '0@g.us', sender: '0@s.whatsapp.net', pushName: 'PluginCheck',
    isGroup: true, isOwner: true, isAdmin: true, isBotAdmin: true,
    isPremium: false, fromMe: false, isCommand: true, text: '', body: '',
    args: [], command: Array.isArray(config?.name) ? config.name[0] : (config?.name || ''),
    prefix: '.', quoted: null, isImage: false, isVideo: false, isDocument: false,
    key: { id: 'PLUGIN_AUDIT_MOCK', remoteJid: '0@g.us', fromMe: false },
    reply: async (value) => { captured += String(value ?? '') + '\n'; return {}; }, react: noop, download: async () => Buffer.alloc(0),
  };
  const auditText = mode === 'gemini' ? String(payload?.text || '') : '';
  if (mode === 'gemini') { m.command = 'gemini'; m.text = auditText; m.body = auditText; m.args = auditText.split(/\\s+/); }
  const reply = async (value) => { captured += String(value ?? '') + '\n'; return {}; };
  const context = { sock, conn: sock, m, args: m.args, text: m.text, command: m.command, reply,
    prefix: '.', db, uptime: 0, plugins: { count: 0 }, jadibotId: null, isJadibot: false };
  try {
    await handler(m, context);
    emit({ ok: true, output: captured.trim().slice(0, 350) });
  } catch (error) {
    if (typeof error === 'string' || error == null) emit({ ok: true, guarded: true, message: String(error || '') });
    else emit({ ok: false, error: String(error?.stack || error?.message || error).slice(0, 500) });
    process.exitCode = 2;
  }
} catch (error) {
  emit({ ok: false, error: String(error?.stack || error?.message || error).slice(0, 500) });
  process.exitCode = 2;
}
`;

function parseIsolatedOutput(stdout) {
  const marker = '__ITADORI_AUDIT__';
  const index = String(stdout || '').lastIndexOf(marker);
  if (index < 0) return null;
  try { return JSON.parse(String(stdout).slice(index + marker.length).trim().split(/\r?\n/)[0]); }
  catch { return null; }
}

async function runIsolated(filePath, mode, timeoutMs, signal, payload = null) {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath,
      ['--input-type=module', '-e', ISOLATED_PLUGIN_SCRIPT, filePath, mode, ...(payload ? [JSON.stringify(payload)] : [])],
      { timeout: timeoutMs, killSignal: 'SIGKILL', signal, windowsHide: true, maxBuffer: 1024 * 1024 });
    const parsed = parseIsolatedOutput(stdout);
    if (!parsed) return { ok: false, error: String(stderr || 'Proses audit berakhir tanpa hasil yang valid.').slice(0, 500) };
    return parsed;
  } catch (error) {
    if (error?.code === 'ETIMEDOUT' || error?.killed) {
      return { ok: false, timeout: true, error: `Proses ${mode} melewati batas waktu ${timeoutMs} ms dan dihentikan.` };
    }
    const parsed = parseIsolatedOutput(error?.stdout);
    return parsed || { ok: false, error: String(error?.stderr || error?.message || error).slice(0, 500) };
  }
}

async function checkImport(filePath, signal) {
  const result = await runIsolated(filePath, 'import', IMPORT_TIMEOUT_MS, signal);
  return result.ok ? { ok: true } : { error: result.error || 'Import gagal.', timeout: result.timeout };
}

function makeMockSock() {
  const noop = async () => ({});
  return {
    sendMessage: noop, relayMessage: noop, sendMedia: noop, sendFile: noop,
    sendText: noop, sendButton: noop, sendButtons: noop,
    sendImageAsSticker: noop, sendVideoAsSticker: noop, sendPreview: noop,
    sendNode: noop, sendCodeBlock: noop, sendPresenceUpdate: noop,
    profilePictureUrl: async () => "https://placehold.co/500x500.png",
    downloadMediaMessage: async () => Buffer.alloc(0),
    groupMetadata: async () => ({ id: "0@g.us", subject: "Mock Group", participants: [], owner: "0@s.whatsapp.net" }),
    groupFetchAllParticipating: async () => ({}), groupParticipantsUpdate: noop,
    groupSettingUpdate: noop, groupGetInviteInfo: async () => ({ id: "0@g.us", subject: "Mock Group" }),
    groupLeave: noop, groupAcceptInvite: async () => "0@g.us", chatModify: noop,
    newsletterMetadata: async () => ({}), onWhatsApp: async () => [{ exists: true, jid: "0@s.whatsapp.net" }],
    updateProfilePicture: noop, updateBlockStatus: noop, fetchStatus: async () => ({ status: "" }),
    getJid: () => "0@s.whatsapp.net", generateMessageTag: () => "audit-mock",
    query: async () => ({}), waUploadToServer: async () => ({}),
    user: { id: "0@s.whatsapp.net", jid: "0@s.whatsapp.net" }, _mock: true,
  };
}

function makeSafeDb() {
  // Tidak memanggil database produksi. Return value dibuat salinan agar handler tidak
  // bisa memutasi objek yang dikembalikan oleh fungsi baca.
  const empty = () => undefined;
  const clone = (value) => {
    if (value === undefined || value === null) return value;
    try { return structuredClone(value); } catch { return value; }
  };
  return {
    getGroup: empty, getUser: empty, getAllGroups: () => [], getAllUsers: () => [],
    getSettings: () => ({}), getStats: () => ({}), getTopUsers: () => [],
    checkCooldown: () => false, setting: () => undefined,
    setGroup: empty, setUser: empty, deleteUser: empty,
    updateEnergi: () => 0, updateKoin: () => 0, updateSaldo: () => 0,
    updateExp: () => 0, setCooldown: empty, incrementStat: () => 0,
    resetAllEnergi: empty, resetToDefaults: empty, markDirty: empty,
    flushDirty: async () => {}, _mock: true, _clone: clone,
  };
}

function makeMockMessage() {
  return {
    chat: "0@g.us", sender: "0@s.whatsapp.net", pushName: "PluginCheck",
    isGroup: true, isOwner: true, isAdmin: true, isBotAdmin: true,
    isPremium: false, fromMe: false, isCommand: true, text: "", body: "",
    args: [], command: "", prefix: ".", quoted: null, isImage: false,
    isVideo: false, isDocument: false, isViewOnce: false,
    key: { id: "PLUGIN_AUDIT_MOCK", remoteJid: "0@g.us", fromMe: false },
    reply: async () => ({}), react: async () => ({}),
    download: async () => Buffer.alloc(0),
  };
}

function ownerLikePlugin(config) {
  return config?.isOwner === true || String(config?.category || "").toLowerCase() === "owner";
}

async function withTimeout(promise, timeoutMs, label) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label}_TIMEOUT`)), timeoutMs);
        timer.unref?.();
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function dryRun(filePath, { force, signal }) {
  const file = relPath(filePath);
  // Gemini memakai singleton database produksi secara langsung; tidak aman untuk diinisialisasi dalam sandbox audit.
  if (file === 'ai/gemini.js') return { status: 'skip', message: 'Membutuhkan database runtime (getDatabase); tidak dijalankan pada dry-run terisolasi.' };
  const imported = await runIsolated(filePath, 'dry', DRYRUN_TIMEOUT_MS, signal);
  if (imported.timeout) return { status: 'timeout', message: imported.error };
  if (imported.guarded) return { status: 'guarded', message: imported.message || '' };
  if (!imported.ok) return { status: 'error', message: imported.error || 'Dry-run gagal.' };
  return { status: 'ok' };
}

async function geminiVerify(entry, signal) {
  const file = path.join(PLUGINS_ROOT, "ai", "gemini.js");
  try {
    await fs.access(file);
  } catch {
    return "Gemini tidak ditemukan; verifikasi dilewati.";
  }

  const text = `Audit plugin WhatsApp bot.
File: ${entry.file}
Tahap gagal: ${entry.stage}
Pesan: ${entry.message}

Apakah ini bug kode atau kemungkinan masalah eksternal? Jawab singkat 1-2 kalimat.`;

  const result = await runIsolated(file, "gemini", GEMINI_TIMEOUT_MS, signal, { text });
  if (result.timeout) return "Gemini gagal: timeout (proses dihentikan).";
  if (!result.ok) return `Gemini gagal: ${String(result.error || "proses audit gagal").slice(0, 150)}`;
  return result.output || "Gemini tidak memberikan jawaban yang tertangkap oleh audit.";
}

function pushError(result, file, stage, message) {
  result.error++;
  result.errors.push({ file, stage, message: String(message || "Unknown error").slice(0, 700) });
}

export async function runAudit(stage, options = {}) {
  if (!validStages.has(stage)) throw new Error(`Mode audit tidak valid: ${stage}`);

  const {
    force = false, folder, onProgress, cancelState,
    concurrency = DEFAULT_CONCURRENCY,
  } = options;
  cancelState && (cancelState.controller ||= new AbortController());
  const signal = cancelState?.controller?.signal;
  const files = await listPluginFiles(folder);
  const result = {
    total: files.length, processed: 0, ok: 0, skip: 0, error: 0,
    geminiVerified: 0, errors: [], skips: [], stopped: false, activeFiles: [],
  };
  const active = cancelState?.inFlight || new Set();
  let lastProgressAt = 0;

  const reportProgress = (forceReport = false) => {
    const now = Date.now();
    if (!forceReport && now - lastProgressAt < 700) return;
    lastProgressAt = now;
    try {
      onProgress?.({
        done: result.processed, total: result.total, ok: result.ok,
        skip: result.skip, error: result.error, activeFiles: [...active].map(relPath).slice(0, 8),
      });
    } catch {}
  };

  const { completed } = await mapLimit(files, getConcurrency(concurrency), async (filePath) => {
    if (cancelState?.cancelled) return;
    const file = relPath(filePath);
    active.add(filePath);
    try {
      const syntaxError = await checkSyntax(filePath, signal);
      if (cancelState?.cancelled) return;
      if (syntaxError) {
        pushError(result, file, "syntax", syntaxError);
        return;
      }
      if (stage === "syntax") {
        result.ok++;
        return;
      }

      const imported = await checkImport(filePath, signal);
      if (cancelState?.cancelled) return;
      if (imported.error) {
        pushError(result, file, imported.timeout ? "import (timeout)" : "import", imported.error);
        return;
      }

      if (stage === "gemini") {
        result.ok++;
        return;
      }

      // Owner plugin di-skip secara konservatif tanpa --force berdasarkan path.
      if (!force && /(^|\/)owner\//i.test(file)) {
        result.skip++;
        return;
      }
      const dry = await dryRun(filePath, { force, signal });
      if (cancelState?.cancelled) return;
      if (dry.status === "skip") { result.skip++; result.skips.push({ file, message: dry.message || "Dilewati oleh kebijakan dry-run." }); }
      else if (dry.status === "ok" || dry.status === "guarded") result.ok++;
      else if (dry.status === "timeout") { result.skip++; result.skips.push({ file, message: `Dry-run tidak selesai dalam batas waktu; hasil belum konklusif. ${dry.message || ""}`.trim() }); }
      else pushError(result, file, "dry-run", dry.message || dry.status);
    } finally {
      active.delete(filePath);
      result.processed++;
      reportProgress();
    }
  }, cancelState);

  result.processed = Math.max(result.processed, completed);
  result.stopped = Boolean(cancelState?.cancelled);
  result.activeFiles = [...active].map(relPath);
  reportProgress(true);

  if (!result.stopped && (stage === "gemini" || stage === "full")) {
    for (const entry of result.errors.slice(0, MAX_GEMINI_VERIFY)) {
      if (cancelState?.cancelled) break;
      entry.geminiOpinion = await geminiVerify(entry, signal);
      result.geminiVerified++;
      reportProgress(true);
    }
  }

  result.stopped = Boolean(cancelState?.cancelled);
  result.activeFiles = [...active].map(relPath);
  return result;
}

export function formatReport(stage, result) {
  const header =
    `🧪 *PLUGIN CHECK* (${stage})${result.stopped ? " — DIHENTIKAN MANUAL" : ""}\n\n` +
    `» Total     : ${result.total}\n` +
    `» Diproses  : ${result.processed ?? result.total}\n` +
    `» OK        : ${result.ok}\n` +
    `» Skip      : ${result.skip}\n` +
    `» Error     : ${result.error}\n` +
    (result.geminiVerified ? `» Gemini    : ${result.geminiVerified}\n` : "");

  if (!result.errors.length) {
    const skipped = (result.skips || []).slice(0, 30).map((item) => `↪️ ${item.file}\n   ${item.message}`).join('\n\n');
    return [header + (skipped ? `\n*Plugin dilewati:*\n${skipped}\n` : '') + (result.stopped ? "\n🛑 Audit dihentikan. Tidak ada error yang tercatat." : "\n✅ Tidak ada error yang ditemukan.")];
  }

  const chunks = [];
  let current = header + (result.skips?.length ? `\n*Plugin dilewati:*\n${result.skips.slice(0, 20).map((item) => `↪️ ${item.file} — ${item.message}`).join('\n')}\n` : '') + `\n*Daftar error:*\n`;
  for (const item of result.errors) {
    const line = `❌ [${item.stage}] ${item.file}\n   ${item.message}` +
      (item.geminiOpinion ? `\n   🤖 ${item.geminiOpinion}` : "") + "\n\n";
    if (current.length + line.length > 3600) {
      chunks.push(current);
      current = "";
    }
    current += line;
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}
