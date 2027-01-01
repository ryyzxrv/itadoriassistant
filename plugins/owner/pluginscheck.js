/**
 * .pluginscheck — menu audit plugin Itadori.
 * Progress dibatasi agar tidak membanjiri WhatsApp.
 */
import { randomBytes } from "node:crypto";
import { generateWAMessageFromContent } from "@rexxhayanasidev/elaina-baileys";
import { runAudit, formatReport } from "../../src/lib/core/plugin-audit.js";

export const config = {
  name: "pluginscheck",
  alias: ["checkplugins", "auditplugins", "plugincheck", "plugintest", "auditplugin"],
  category: "owner",
  description: "Audit plugin: syntax, import, dry-run, dan Gemini",
  usage: ".pluginscheck [1-4 / syntax|dry|gemini|full] [folder] [--force]",
  example: ".pluginscheck full tools --force",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

const STAGES = Object.freeze({ "1": "syntax", "2": "dry", "3": "gemini", "4": "full" });
const VALID_STAGES = new Set(["syntax", "dry", "gemini", "full"]);
const sessions = new Map();
const runningAudits = new Map();
const SESSION_TTL = 2 * 60 * 1000;
const MAX_SESSIONS = 100;

function token() {
  return randomBytes(12).toString("hex");
}

function pruneSessions() {
  const now = Date.now();
  for (const [key, value] of sessions) if (value.expires <= now) sessions.delete(key);
  while (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value);
}

function newSession(sender, chat) {
  pruneSessions();
  const id = token();
  sessions.set(id, { sender, chat, expires: Date.now() + SESSION_TTL });
  return id;
}

function progressBar(done, total, width = 12) {
  const filled = total ? Math.max(0, Math.min(width, Math.round((done / total) * width))) : 0;
  return "▓".repeat(filled) + "░".repeat(width - filled);
}

async function sendInteractive(m, sock, body, buttons) {
  const msg = generateWAMessageFromContent(
    m.chat,
    { interactiveMessage: { body: { text: body }, nativeFlowMessage: { buttons } } },
    { quoted: m, userJid: sock.user?.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

async function sendMenu(m, sock) {
  const id = newSession(m.sender, m.chat);
  const buttons = [
    ["1️⃣ Syntax", "syntax"], ["2️⃣ Dry-run", "dry"],
    ["3️⃣ Gemini verify", "gemini"], ["4️⃣ Full", "full"],
  ].map(([label, stage]) => ({
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({ display_text: label, id: `${m.prefix}pluginscheck run ${id} ${stage}` }),
  }));
  return sendInteractive(
    m, sock,
    `🧪 *PLUGIN CHECK*\n\nPilih level audit (berlaku 2 menit):\n` +
    `1️⃣ Syntax — pemeriksaan sintaks\n` +
    `2️⃣ Dry-run — syntax + import + handler mock\n` +
    `3️⃣ Gemini — syntax + import + verifikasi error\n` +
    `4️⃣ Full — seluruh pemeriksaan`,
    buttons,
  );
}

async function sendStopButton(m, sock, runId) {
  const button = {
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({
      display_text: "🛑 Stop Audit",
      id: `${m.prefix}pluginscheck stopaudit ${runId}`,
    }),
  };
  return sendInteractive(m, sock, "🛑 Tekan tombol ini untuk menghentikan audit.", [button]);
}

async function runAndReport(m, stage, options, sock) {
  if (runningAudits.size >= 1) return m.reply("⚠️ Audit lain sedang berjalan. Tunggu sampai selesai atau hentikan audit aktif.");
  const runId = token();
  const cancelState = { cancelled: false, inFlight: new Set() };
  const record = { sender: m.sender, chat: m.chat, cancelState };
  runningAudits.set(runId, record);

  let statusMessage;
  const started = Date.now();
  let lastProgressEdit = 0;

  try {
    await m.react("🕕");
    statusMessage = await sock.sendMessage(m.chat, { text: `🧪 Audit *${stage}* sedang disiapkan...` }, { quoted: m });
    await sendStopButton(m, sock, runId);

    const onProgress = (progress) => {
      if (cancelState.cancelled) return;
      const now = Date.now();
      if (now - lastProgressEdit < 1500 && progress.done < progress.total) return;
      lastProgressEdit = now;
      const pct = progress.total ? Math.round(progress.done / progress.total * 100) : 100;
      const active = progress.activeFiles?.length
        ? `\n» Aktif: ${progress.activeFiles.slice(0, 3).join(", ")}`
        : "";
      const text =
        `🧪 Audit *${stage}* berjalan...\n\n` +
        `${progressBar(progress.done, progress.total)} ${pct}%\n` +
        `» ${progress.done}/${progress.total} file diproses\n` +
        `» OK ${progress.ok} | Skip ${progress.skip} | Error ${progress.error}` +
        `\n» ${Math.floor((now - started) / 1000)} detik${active}`;
      Promise.resolve(sock.sendMessage(m.chat, { text, edit: statusMessage.key })).catch(() => {});
    };

    const result = await runAudit(stage, {
      force: Boolean(options.force),
      folder: options.folder,
      onProgress,
      cancelState,
    });

    const seconds = Math.floor((Date.now() - started) / 1000);
    const ending = result.stopped
      ? `🛑 Audit *${stage}* dihentikan setelah ${seconds} detik. Laporan parsial menyusul.`
      : `✅ Audit *${stage}* selesai dalam ${seconds} detik. Laporan menyusul.`;
    await sock.sendMessage(m.chat, { text: ending, edit: statusMessage.key }).catch(() => {});

    for (const chunk of formatReport(stage, result)) await m.reply(chunk);
    await m.react(result.error ? "⚠️" : "✅");
  } catch (error) {
    await m.react("❌").catch?.(() => {});
    await m.reply(`❌ Audit gagal: ${String(error?.stack || error?.message || error).slice(0, 1200)}`);
  } finally {
    runningAudits.delete(runId);
  }
}

async function stopAudit(m, runId) {
  const record = runningAudits.get(runId);
  if (!record || record.sender !== m.sender || record.chat !== m.chat) {
    return m.reply("❌ Audit tidak ditemukan, sudah selesai, atau tombol ini bukan milik sesi chat ini.");
  }
  if (record.cancelState.cancelled) return m.reply("🛑 Permintaan Stop sudah diterima.");
  record.cancelState.cancelled = true;
  record.cancelState.controller?.abort();
  const active = [...record.cancelState.inFlight].map((file) => file.replace(/\\/g, "/"));
  return m.reply(
    `🛑 Permintaan Stop diterima.\n` +
    `» File aktif saat diminta berhenti: ${active.length ? active.join(", ") : "tidak ada"}\n` +
    `» Worker tidak akan mengambil file baru. Proses pemeriksaan aktif dihentikan; laporan parsial akan segera dikirim.`,
  );
}

async function handler(m, { sock }) {
  const args = [...(m.args || [])].map(String);
  const force = args.includes("--force");
  const filtered = args.filter((arg) => arg !== "--force");

  if (filtered[0] === "stopaudit") return stopAudit(m, filtered[1]);
  if (filtered[0] === "run") {
    const [, id, requestedStage] = filtered;
    const session = sessions.get(id);
    sessions.delete(id);
    if (!session || session.expires < Date.now() || session.sender !== m.sender || session.chat !== m.chat) {
      return m.reply(`❌ Menu kedaluwarsa atau bukan milik sesi ini. Kirim ulang ${m.prefix}pluginscheck.`);
    }
    if (!VALID_STAGES.has(requestedStage)) return m.reply("❌ Mode audit tidak valid.");
    return runAndReport(m, requestedStage, { force, folder: filtered[3] }, sock);
  }

  if (!filtered.length) return sendMenu(m, sock);

  const raw = filtered[0].toLowerCase();
  const stage = STAGES[raw] || (VALID_STAGES.has(raw) ? raw : null);
  if (!stage) {
    return m.reply(
      `❌ Pilihan tidak dikenal.\n` +
      `Gunakan ${m.prefix}pluginscheck untuk menu, atau:\n` +
      `1 / syntax | 2 / dry | 3 / gemini | 4 / full\n` +
      `Tambahan: --force untuk menyertakan plugin kategori owner.`,
    );
  }

  return runAndReport(m, stage, { force, folder: filtered[1] }, sock);
}

export { handler };
