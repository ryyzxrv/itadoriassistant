import fs from "fs";
import os from "os";
import path from "path";
import AdmZip from "adm-zip";
import { execFile } from "child_process";
import { promisify } from "util";
const execFileAsync = promisify(execFile);
import { generateWAMessageFromContent, prepareWAMessageMedia } from "@rexxhayanasidev/elaina-baileys";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";

const pluginConfig = {
  name: "replacebot",
  alias: ["updatebot"],
  category: "owner",
  description: "Timpa file bot dari zip yang di-reply",
  usage: ".replacebot (reply file zip)",
  example: ".replacebot",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: true,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

// Data, sesi, dan rahasia tidak pernah ditimpa
const PROTECTED = /(^|\/)(node_modules|storage|database|backup|\.git)(\/|$)|(^|\/)(config\.js|\.env)$/;

/**
 * Logika inti timpa file bot dari buffer zip. Dipakai baik dari command
 * `.replacebot` (reply manual) maupun dari alur auto-deteksi zip (zipaction.js).
 * @returns {{count:number, backup:string}} kalau sukses
 * @throws {Error} pesan siap tampil ke user kalau gagal/dibatalkan
 */
export async function replaceFromZip(zipBuffer) {
  const zip = new AdmZip(zipBuffer);
  let files = zip
    .getEntries()
    .filter((e) => !e.isDirectory)
    .map((e) => ({ name: e.entryName.replace(/\\/g, "/"), data: e.getData() }));

  // Buang folder pembungkus kalau semua file ada di dalam satu folder
  const root = files[0]?.name.split("/")[0];
  if (root && !["plugins", "src"].includes(root) && files.every((f) => f.name.startsWith(`${root}/`))) {
    files = files.map((f) => ({ ...f, name: f.name.slice(root.length + 1) }));
  }
  files = files.filter((f) => !PROTECTED.test(f.name) && !f.name.split("/").includes("..") && !path.isAbsolute(f.name));
  if (!files.length) throw new Error("❌ Tidak ada file yang bisa diganti.");

  // Cek sintaks semua file JS dulu; satu error = batal semua
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "replace-"));
  try {
    fs.writeFileSync(path.join(temp, "package.json"), '{"type":"module"}');
    for (const f of files.filter((f) => f.name.endsWith(".js"))) {
      const target = path.join(temp, f.name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, f.data);
      try {
        // execFile (async), BUKAN execFileSync: kalau zip-nya banyak file,
        // versi sync nge-block event loop sampai beberapa detik berturut-turut
        // dan bikin koneksi WhatsApp (Baileys) kena timeout/putus di tengah proses.
        await execFileAsync(process.execPath, ["--check", target], { timeout: 5000 });
      } catch (e) {
        throw new Error(`❌ Batal, ${f.name} error:\n\n${String(e.stderr || e.message).slice(0, 600)}`);
      }
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }

  const backup = path.join(process.cwd(), "backup", `replace-${Date.now()}`);
  for (const f of files) {
    const target = path.join(process.cwd(), f.name);
    if (fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(path.join(backup, f.name)), { recursive: true });
      fs.copyFileSync(target, path.join(backup, f.name));
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, f.data);
  }

  return { count: files.length, backup: path.relative(process.cwd(), backup) };
}

export async function sendRestartButton(m, sock, text) {
  const media = await prepareWAMessageMedia(
    { image: { url: getRandomFeatureThumb() } },
    { upload: sock.waUploadToServer },
  ).catch(() => ({}));
  const msg = generateWAMessageFromContent(
    m.chat,
    {
      interactiveMessage: {
        body: { text },
        header: { hasMediaAttachment: true, ...media },
        nativeFlowMessage: {
          buttons: [{ name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "🔄 Restart Bot", id: `${m.prefix}restart` }) }],
        },
      },
    },
    { quoted: m, userJid: sock.user.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

async function handler(m, { sock }) {
  const quoted = m.quoted;
  const name = quoted?.filename || quoted?.fileName || quoted?.message?.documentMessage?.fileName || "";
  if (!quoted || !(name.endsWith(".zip") || quoted.mimetype === "application/zip")) {
    return m.reply(`Reply file .zip dengan ${m.prefix}replacebot`);
  }

  try {
    const { count, backup } = await replaceFromZip(await quoted.download());
    await sendRestartButton(m, sock, `✅ ${count} file diganti.\nBackup: ${backup}`);
  } catch (error) {
    await m.reply(error.message || "❌ Gagal mengganti file.");
  }
}

export default { config: pluginConfig, handler };
