// Itadori Assistant — Plugin Audit Engine
// Empat mode: syntax, dry, gemini, full.
// Catatan: timeout pada handler membatasi waktu tunggu, bukan membunuh eksekusi handler.
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadPlugin } from "./plugins.js";

const execFileAsync = promisify(execFile);
const PLUGINS_ROOT = path.resolve(process.cwd(), "plugins");
const SYNTAX_TIMEOUT_MS = 7000;
const DRYRUN_TIMEOUT_MS = 5000;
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

async function checkSyntax(filePath) {
  try {
    await execFileAsync(process.execPath, ["--check", filePath], {
      timeout: SYNTAX_TIMEOUT_MS,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
    });
    return null;
  } catch (error) {
    return String(error?.stderr || error?.message || "Syntax error").trim().slice(0, 500);
  }
}

async function checkImport(filePath) {
  try {
    // loadPlugin saat ini menangkap error import dan mengembalikan null.
    // Pesan di sini sengaja tidak mengarang detail yang tidak diekspos loader.
    const plugin = await loadPlugin(filePath, true);
    if (!plugin) return { error: "Plugin gagal dimuat atau tidak memiliki export config + handler yang valid. Periksa log plugin untuk detail import." };
    if (typeof plugin.handler !== "function") return { error: "Export handler bukan fungsi." };
    return { plugin };
  } catch (error) {
    return { error: String(error?.stack || error?.message || error).slice(0, 500) };
  }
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

async function dryRun(plugin, { force }) {
  if (ownerLikePlugin(plugin.config) && !force) return { status: "skip", message: "Plugin owner (gunakan --force untuk ikutkan)." };

  const sock = makeMockSock();
  const m = makeMockMessage();
  const db = makeSafeDb();
  m.command = Array.isArray(plugin.config.name) ? plugin.config.name[0] : plugin.config.name;

  const context = {
    sock, conn: sock, m, args: [], text: "", command: m.command, prefix: ".",
    db, uptime: 0, plugins: { count: 0 }, jadibotId: null, isJadibot: false,
  };

  try {
    await withTimeout(plugin.handler(m, context), DRYRUN_TIMEOUT_MS, "DRYRUN");
    return { status: "ok" };
  } catch (error) {
    if (error?.message === "DRYRUN_TIMEOUT") return { status: "timeout", message: "Handler melewati batas waktu 5 detik; eksekusi yang sudah dimulai belum tentu berhenti." };
    if (typeof error === "string" || error === undefined || error === null) {
      return { status: "guarded", message: typeof error === "string" ? error.slice(0, 200) : "" };
    }
    return { status: "error", message: String(error?.stack || error?.message || error).slice(0, 500) };
  }
}

let geminiPluginCache;
async function getGeminiPlugin() {
  if (geminiPluginCache !== undefined) return geminiPluginCache;
  const file = path.join(PLUGINS_ROOT, "ai", "gemini.js");
  try {
    await fs.access(file);
    const plugin = await loadPlugin(file, false);
    geminiPluginCache = plugin?.handler ? plugin : null;
  } catch {
    geminiPluginCache = null;
  }
  return geminiPluginCache;
}

async function geminiVerify(entry) {
  const plugin = await getGeminiPlugin();
  if (!plugin) return "Gemini tidak ditemukan atau gagal dimuat; verifikasi dilewati.";

  let captured = "";
  const sock = makeMockSock();
  sock.sendMessage = async (_jid, content) => {
    captured += `${content?.text || content?.caption || ""}\n`;
    return {};
  };
  const m = makeMockMessage();
  m.command = "gemini";
  m.text = `Audit plugin WhatsApp bot.\nFile: ${entry.file}\nTahap gagal: ${entry.stage}\nPesan: ${entry.message}\n\nApakah ini bug kode atau kemungkinan masalah eksternal? Jawab singkat 1-2 kalimat.`;
  m.args = m.text.split(/\s+/);
  const context = { sock, conn: sock, m, args: m.args, text: m.text, command: "gemini", prefix: "." };

  try {
    await withTimeout(plugin.handler(m, context), GEMINI_TIMEOUT_MS, "GEMINI");
    return captured.trim().slice(0, 350) || "Gemini tidak memberikan jawaban yang tertangkap oleh audit.";
  } catch (error) {
    return `Gemini gagal: ${error?.message === "GEMINI_TIMEOUT" ? "timeout" : String(error?.message || error).slice(0, 150)}`;
  }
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
  const files = await listPluginFiles(folder);
  const result = {
    total: files.length, processed: 0, ok: 0, skip: 0, error: 0,
    geminiVerified: 0, errors: [], stopped: false, activeFiles: [],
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
      const syntaxError = await checkSyntax(filePath);
      if (syntaxError) {
        pushError(result, file, "syntax", syntaxError);
        return;
      }
      if (stage === "syntax") {
        result.ok++;
        return;
      }

      const imported = await checkImport(filePath);
      if (imported.error) {
        pushError(result, file, "import", imported.error);
        return;
      }

      if (stage === "gemini") {
        result.ok++;
        return;
      }

      const dry = await dryRun(imported.plugin, { force });
      if (dry.status === "skip") result.skip++;
      else if (dry.status === "ok" || dry.status === "guarded") result.ok++;
      else pushError(result, file, dry.status === "timeout" ? "dry-run (timeout)" : "dry-run", dry.message || dry.status);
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
      entry.geminiOpinion = await geminiVerify(entry);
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
    return [header + (result.stopped ? "\n🛑 Audit dihentikan. Tidak ada error yang tercatat." : "\n✅ Tidak ada error yang ditemukan.")];
  }

  const chunks = [];
  let current = header + "\n*Daftar error:*\n";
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
