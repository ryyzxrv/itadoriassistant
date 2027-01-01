// Mesin audit buat .pluginscheck. Dipisah dari file plugin-nya supaya gampang dites/dibaca.
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
const execFileAsync = promisify(execFile);
import { loadPlugin } from "./plugins.js";
import { getDatabase } from "../data/database.js";

const PLUGINS_ROOT = path.join(process.cwd(), "plugins");
const SYNTAX_TIMEOUT_MS = 5000;
const DRYRUN_TIMEOUT_MS = 5000;
const GEMINI_TIMEOUT_MS = 15000;
const MAX_GEMINI_VERIFY = 5; // batasi berapa error yang ditanyakan ke Gemini per sesi
const CONCURRENCY = 15; // batas paralel biar RAM/CPU container nggak jebol

/** Semua file plugin (rekursif), file berawalan "_" diabaikan (helper, bukan command). */
export function listPluginFiles(folderFilter) {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith("_")) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js")) out.push(full);
    }
  };
  walk(PLUGINS_ROOT);
  if (!folderFilter) return out;
  const prefix = path.join(PLUGINS_ROOT, folderFilter) + path.sep;
  return out.filter((f) => f.startsWith(prefix));
}

/**
 * Jalanin fungsi-fungsi secara paralel terbatas (bukan sekaligus semua, bukan satu-satu).
 * @param {{cancelled:boolean}} [cancelState] kalau .cancelled jadi true, nggak ambil item baru lagi
 *   (yang lagi jalan dibiarin selesai sendiri, nggak dipaksa berhenti di tengah).
 */
async function mapLimit(items, limit, fn, cancelState) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      if (cancelState?.cancelled) return;
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function relPath(filePath) {
  return path.relative(PLUGINS_ROOT, filePath).replace(/\\/g, "/");
}

// ───────── Tahap 1: syntax ─────────
async function checkSyntax(filePath) {
  try {
    // execFile (async), BUKAN execFileSync: dengan ribuan file, versi sync
    // nge-block event loop berturut-turut dan bikin koneksi WhatsApp timeout
    // di tengah audit — sama kayak bug yang kejadian di .replacebot.
    await execFileAsync(process.execPath, ["--check", filePath], { timeout: SYNTAX_TIMEOUT_MS });
    return null;
  } catch (e) {
    return String(e.stderr || e.message || "syntax error").trim().slice(0, 300);
  }
}

// ───────── Tahap 2: import & export ─────────
async function checkImport(filePath) {
  try {
    const plugin = await loadPlugin(filePath, true);
    if (!plugin) return { error: "Tidak menghasilkan config+handler yang valid" };
    if (typeof plugin.handler !== "function") return { error: "Tidak ada fungsi handler" };
    return { plugin };
  } catch (e) {
    return { error: String(e.message || e).slice(0, 300) };
  }
}

// ───────── Tahap 3: dry-run ─────────
function makeMockSock() {
  const noop = async () => ({});
  const emptyBuffer = async () => Buffer.alloc(0);
  return {
    // Dari yang paling sering dipakai plugin (biar dry-run nggak banyak
    // false-alarm "xxx is not a function" gara-gara mock-nya kurang lengkap).
    sendMessage: noop,
    relayMessage: noop,
    sendMedia: noop,
    sendFile: noop,
    sendText: noop,
    sendButton: noop,
    sendButtons: noop,
    sendImageAsSticker: noop,
    sendVideoAsSticker: noop,
    sendPreview: noop,
    sendNode: noop,
    sendCodeBlock: noop,
    sendPresenceUpdate: noop,
    profilePictureUrl: async () => "https://placehold.co/500x500.png",
    downloadMediaMessage: emptyBuffer,
    groupMetadata: async () => ({ id: "0@g.us", subject: "Mock Group", participants: [], owner: "0@s.whatsapp.net" }),
    groupFetchAllParticipating: async () => ({}),
    groupParticipantsUpdate: noop,
    groupSettingUpdate: noop,
    groupGetInviteInfo: async () => ({ id: "0@g.us", subject: "Mock Group" }),
    groupLeave: noop,
    groupAcceptInvite: async () => "0@g.us",
    chatModify: noop,
    newsletterMetadata: async () => ({}),
    onWhatsApp: async () => [{ exists: true, jid: "0@s.whatsapp.net" }],
    updateProfilePicture: noop,
    updateBlockStatus: noop,
    fetchStatus: async () => ({ status: "" }),
    getJid: () => "0@s.whatsapp.net",
    generateMessageTag: () => `mock-${Date.now()}`,
    query: async () => ({}),
    waUploadToServer: async () => ({}),
    user: { id: "0@s.whatsapp.net", jid: "0@s.whatsapp.net" },
    _mock: true,
  };
}

/** db read-only: baca beneran boleh, tulis dibikin no-op biar dry-run nggak nyampah ke database asli. */
function makeSafeDb() {
  const real = getDatabase();
  const readThrough = (name) => real[name]?.bind(real) || (() => undefined);
  return {
    getGroup: readThrough("getGroup"),
    getUser: readThrough("getUser"),
    getAllGroups: readThrough("getAllGroups"),
    getAllUsers: readThrough("getAllUsers"),
    getSettings: readThrough("getSettings"),
    getStats: readThrough("getStats"),
    getTopUsers: readThrough("getTopUsers"),
    checkCooldown: readThrough("checkCooldown"),
    setting: (key, value) => (value === undefined ? real.setting(key) : undefined),
    setGroup: () => {},
    setUser: () => {},
    deleteUser: () => {},
    updateEnergi: () => 0,
    updateKoin: () => 0,
    updateSaldo: () => 0,
    updateExp: () => 0,
    setCooldown: () => {},
    incrementStat: () => 0,
    resetAllEnergi: () => {},
    resetToDefaults: () => {},
    markDirty: () => {},
    flushDirty: async () => {},
    _mock: true,
  };
}

function makeMockMessage(sock) {
  const m = {
    chat: "0@g.us",
    sender: "0@s.whatsapp.net",
    pushName: "PluginCheck",
    isGroup: true,
    isOwner: true,
    isAdmin: true,
    isBotAdmin: true,
    isPremium: false,
    fromMe: false,
    isCommand: true,
    text: "",
    body: "",
    args: [],
    command: "",
    prefix: ".",
    quoted: null,
    isImage: false,
    isVideo: false,
    isDocument: false,
    isViewOnce: false,
    key: { id: "MOCK", remoteJid: "0@g.us", fromMe: false },
    reply: async () => ({}),
    react: async () => ({}),
    download: async () => Buffer.alloc(0),
  };
  return m;
}

const ownerLikePlugin = (config) =>
  config?.isOwner === true || String(config?.category).toLowerCase() === "owner";

async function dryRun(plugin, filePath, { force }) {
  if (ownerLikePlugin(plugin.config) && !force) {
    return { status: "skip", reason: "plugin owner (pakai --force buat ikutkan)" };
  }

  const sock = makeMockSock();
  const db = makeSafeDb();
  const m = makeMockMessage(sock);
  m.command = Array.isArray(plugin.config.name) ? plugin.config.name[0] : plugin.config.name;

  const context = {
    sock,
    conn: sock,
    m,
    args: [],
    text: "",
    command: m.command,
    prefix: ".",
    db,
    uptime: 0,
    plugins: { count: 0 },
    jadibotId: null,
    isJadibot: false,
  };

  let timer;
  try {
    await Promise.race([
      plugin.handler(m, context),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("__TIMEOUT__")), DRYRUN_TIMEOUT_MS);
      }),
    ]);
    return { status: "ok" };
  } catch (err) {
    if (err?.message === "__TIMEOUT__") return { status: "timeout" };
    // Pola bot ini: throw string = pesan panduan ("reply dulu gambarnya", dst),
    // bukan bug beneran — jangan dihitung error, karena memang gitu by design
    // waktu dry-run dikasih input kosong.
    if (typeof err === "string" || err === undefined || err === null) {
      return { status: "guarded", message: typeof err === "string" ? err.slice(0, 200) : "" };
    }
    return { status: "error", message: String(err.message || err).slice(0, 300) };
  } finally {
    clearTimeout(timer);
  }
}

// ───────── Tahap 4: verifikasi via .gemini internal ─────────
let geminiPluginCache;
async function getGeminiPlugin() {
  if (geminiPluginCache !== undefined) return geminiPluginCache;
  const file = path.join(PLUGINS_ROOT, "ai", "gemini.js");
  if (!fs.existsSync(file)) return (geminiPluginCache = null);
  try {
    const plugin = await loadPlugin(file, false);
    geminiPluginCache = plugin?.handler ? plugin : null;
  } catch {
    geminiPluginCache = null;
  }
  return geminiPluginCache;
}

async function geminiVerify(entry) {
  const geminiPlugin = await getGeminiPlugin();
  if (!geminiPlugin) return "(.gemini tidak ditemukan/gagal dimuat, dilewati)";

  let captured = "";
  const sock = makeMockSock();
  sock.sendMessage = async (_jid, content) => {
    captured += (content?.text || content?.caption || "") + "\n";
    return {};
  };
  const m = makeMockMessage(sock);
  m.command = "gemini";
  m.text =
    `Audit plugin WhatsApp bot. File: ${entry.file}\n` +
    `Tahap gagal: ${entry.stage}\n` +
    `Pesan error: ${entry.message}\n\n` +
    `Ini bug nyata di kode plugin, atau kemungkinan cuma masalah jaringan/API eksternal yang lagi down? Jawab singkat 1-2 kalimat.`;
  m.args = m.text.split(" ");

  const context = { sock, conn: sock, m, args: m.args, text: m.text, command: "gemini", prefix: "." };

  let timer;
  try {
    await Promise.race([
      geminiPlugin.handler(m, context),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("__TIMEOUT__")), GEMINI_TIMEOUT_MS);
      }),
    ]);
    return captured.trim().slice(0, 300) || "(.gemini tidak memberi jawaban)";
  } catch (e) {
    return `(.gemini gagal diverifikasi: ${e?.message === "__TIMEOUT__" ? "timeout" : String(e.message || e).slice(0, 150)})`;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {"syntax"|"dry"|"gemini"|"full"} stage
 * @param {{ force?: boolean, folder?: string, onProgress?: (done:number, total:number)=>void,
 *           cancelState?: {cancelled:boolean, inFlight:Set<string>} }} opts
 */
export async function runAudit(stage, opts = {}) {
  const { force = false, folder, onProgress, cancelState } = opts;
  const files = listPluginFiles(folder);
  const result = { total: files.length, ok: 0, skip: 0, error: 0, geminiVerified: 0, errors: [], stopped: false };

  let done = 0;
  await mapLimit(files, CONCURRENCY, async (filePath) => {
    const file = relPath(filePath);
    cancelState?.inFlight?.add(filePath);
    try {
    const syntaxErr = await checkSyntax(filePath);
    if (syntaxErr) {
      result.error++;
      result.errors.push({ file, stage: "syntax", message: syntaxErr });
      done++;
      onProgress?.(done, files.length);
      return;
    }

    if (stage === "syntax") {
      result.ok++;
      done++;
      onProgress?.(done, files.length);
      return;
    }

    const imported = await checkImport(filePath);
    if (imported.error) {
      result.error++;
      result.errors.push({ file, stage: "import", message: imported.error });
      done++;
      onProgress?.(done, files.length);
      return;
    }

    if (stage === "dry" || stage === "gemini" || stage === "full") {
      const dr = await dryRun(imported.plugin, filePath, { force });
      if (dr.status === "skip") result.skip++;
      else if (dr.status === "ok" || dr.status === "guarded") result.ok++;
      else {
        result.error++;
        result.errors.push({ file, stage: dr.status === "timeout" ? "dry-run (timeout)" : "dry-run", message: dr.message || "timeout" });
      }
    } else {
      result.ok++;
    }
    done++;
    onProgress?.(done, files.length);
    } finally {
      cancelState?.inFlight?.delete(filePath);
    }
  }, cancelState);

  result.stopped = !!cancelState?.cancelled;

  if (!result.stopped && (stage === "gemini" || stage === "full")) {
    if (stage === "gemini") {
      // mode "gemini" murni: verifikasi error dari stage import/syntax tanpa dry-run dulu
    }
    const toVerify = result.errors.slice(0, MAX_GEMINI_VERIFY);
    for (const entry of toVerify) {
      entry.geminiOpinion = await geminiVerify(entry);
      result.geminiVerified++;
    }
  }

  return result;
}

export function formatReport(stage, result) {
  const header =
    `🧪 *PLUGIN CHECK* (${stage})${result.stopped ? " — DIHENTIKAN MANUAL" : ""}\n\n` +
    `» Total   : ${result.total}${result.stopped ? " (nggak semua kecek, dihentikan di tengah)" : ""}\n` +
    `» OK      : ${result.ok}\n` +
    `» Skip    : ${result.skip}\n` +
    `» Error   : ${result.error}\n` +
    (result.geminiVerified ? `» Gemini verified : ${result.geminiVerified}\n` : "");

  if (!result.errors.length) return [header + "\n✅ Semua aman, nggak ada error."];

  const lines = result.errors.map(
    (e) =>
      `❌ [${e.stage}] ${e.file}\n   ${e.message}` +
      (e.geminiOpinion ? `\n   🤖 ${e.geminiOpinion}` : ""),
  );

  // Dipecah per ~3900 karakter biar nggak kena limit/flood pas dikirim
  const chunks = [];
  let current = header + "\n*Daftar error:*\n";
  for (const line of lines) {
    if (current.length + line.length + 2 > 3900) {
      chunks.push(current);
      current = "";
    }
    current += line + "\n\n";
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}
