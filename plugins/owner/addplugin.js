/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";
import { execFile } from "child_process";
import { promisify } from "util";
const execFileAsync = promisify(execFile);
import { pathToFileURL } from "url";
import { generateWAMessageFromContent, prepareWAMessageMedia } from "@rexxhayanasidev/elaina-baileys";
import { hotReloadPlugin } from "../../src/lib/core/plugins.js";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";
import te from "../../src/lib/core/error.js";

const pluginConfig = {
  name: "addplugin",
  alias: ["addpl", "tambahplugin"],
  category: "owner",
  description: "Tambah plugin baru dari code yang di-reply, atau dari zip berisi banyak plugin",
  usage: ".addplugin [namafile] [folder]",
  example: ".addplugin bliblidl downloader",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function checkPlugin(filePath) {
  try {
    // execFile (async): zip addplugin bisa berisi banyak file sekaligus, versi
    // sync nge-block event loop dan bikin koneksi WhatsApp kena timeout/putus.
    await execFileAsync(process.execPath, ["--check", filePath], { timeout: 5000 });
    await import(`${pathToFileURL(filePath).href}?check=${Date.now()}`);
    const result = await hotReloadPlugin(filePath);
    return result.success ? null : result.error;
  } catch (e) {
    return String(e.stderr || e.message).trim().slice(0, 800);
  }
}

export async function sendResult(m, sock, text) {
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

function extractPluginInfo(code) {
  const info = { name: null, category: null };
  const nameMatch = code.match(/name:\s*['"`]([^'"`]+)['"]/i);
  if (nameMatch) info.name = nameMatch[1];
  const categoryMatch = code.match(/category:\s*['"`]([^'"`]+)['"]/i);
  if (categoryMatch) info.category = categoryMatch[1];
  return info;
}

/**
 * Tambah banyak plugin sekaligus dari buffer zip. Tiap file .js dicek satu-satu;
 * yang gagal dibatalkan sendiri-sendiri, tidak menggagalkan yang lain.
 * File ditempatkan sesuai struktur folder di dalam zip (relatif ke folder plugins/),
 * atau ke folder "other" kalau cuma file lepas tanpa folder.
 * @returns {{added:string[], failed:{file:string, error:string}[]}}
 */
export async function addPluginsFromZip(zipBuffer) {
  const zip = new AdmZip(zipBuffer);
  let entries = zip
    .getEntries()
    .filter((e) => !e.isDirectory && e.entryName.replace(/\\/g, "/").endsWith(".js"))
    .map((e) => ({ name: e.entryName.replace(/\\/g, "/"), data: e.getData() }));

  if (!entries.length) throw new Error("❌ Tidak ada file .js di dalam zip.");

  // Buang folder pembungkus tunggal (mis. "update-xyz/plugins/...")
  const root = entries[0].name.split("/")[0];
  if (entries.every((f) => f.name.startsWith(`${root}/`))) {
    entries = entries.map((f) => ({ ...f, name: f.name.slice(root.length + 1) }));
  }

  const pluginsDir = path.join(process.cwd(), "plugins");
  const added = [];
  const failed = [];

  for (const entry of entries) {
    // "plugins/owner/foo.js" -> "owner/foo.js"; "owner/foo.js" tetap; "foo.js" -> "other/foo.js"
    let rel = entry.name.startsWith("plugins/") ? entry.name.slice("plugins/".length) : entry.name;
    if (!rel.includes("/")) rel = `other/${rel}`;
    if (rel.split("/").includes("..")) {
      failed.push({ file: entry.name, error: "Path tidak valid" });
      continue;
    }

    const filePath = path.join(pluginsDir, rel);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });

    let backupData = null;
    if (fs.existsSync(filePath)) backupData = fs.readFileSync(filePath);
    fs.writeFileSync(filePath, entry.data);

    const error = await checkPlugin(filePath);
    if (error) {
      if (backupData) fs.writeFileSync(filePath, backupData);
      else fs.unlinkSync(filePath);
      failed.push({ file: rel, error });
    } else {
      added.push(rel);
    }
  }

  return { added, failed };
}

async function handler(m, { sock }) {
  const quoted = m.quoted;
  const quotedName = quoted?.filename || quoted?.fileName || quoted?.message?.documentMessage?.fileName || "";

  if (quoted && (quotedName.endsWith(".zip") || quoted.mimetype === "application/zip")) {
    await m.react("🕕");
    try {
      const { added, failed } = await addPluginsFromZip(await quoted.download());
      const lines = [
        added.length ? `✅ *${added.length} plugin aktif:*\n${added.map((f) => `• ${f}`).join("\n")}` : "",
        failed.length ? `❌ *${failed.length} gagal:*\n${failed.map((f) => `• ${f.file} — ${f.error.slice(0, 150)}`).join("\n")}` : "",
      ].filter(Boolean).join("\n\n");
      await m.react(failed.length && !added.length ? "❌" : "✅");
      return sendResult(m, sock, lines || "❌ Tidak ada plugin yang ditambahkan.");
    } catch (error) {
      await m.react("❌");
      return m.reply(error.message || "❌ Gagal memproses zip.");
    }
  }

  if (!quoted) {
    return m.reply(
      `📦 *ADD PLUGIN*\n\n` +
        `Reply code plugin dengan caption:\n` +
        `\`${m.prefix}addplugin\` - Auto detect\n` +
        `\`${m.prefix}addplugin namafile\` - Custom nama\n` +
        `\`${m.prefix}addplugin namafile folder\` - Custom nama + folder\n\n` +
        `Atau reply file .zip berisi banyak plugin sekaligus.`,
    );
  }

  let code = quoted.text || quoted.body || "";

  if (
    quoted.mimetype === "application/javascript" ||
    quoted.filename?.endsWith(".js")
  ) {
    try {
      code = (await quoted.download()).toString();
    } catch (e) {
      return m.reply(`❌ *GAGAL*\n\nGagal download file`);
    }
  }

  if (!code || code.length < 50) {
    return m.reply(`❌ *GAGAL*\n\nCode terlalu pendek atau tidak valid`);
  }

  const hasExport = code.includes("module.exports") || code.includes("export ");
  const hasConfig = code.includes("pluginConfig") || code.includes("config");
  if (!hasExport || !hasConfig) {
    return m.reply(
      `❌ *GAGAL*\n\nCode bukan format plugin yang valid\nHarus ada export dan config`,
    );
  }

  const extracted = extractPluginInfo(code);
  const args = m.args;

  let fileName = args[0] || extracted.name;
  let folderName = args[1] || extracted.category;

  if (!fileName) {
    return m.reply(
      `❌ *GAGAL*\n\nTidak bisa mendeteksi nama plugin\nGunakan \`${m.prefix}addplugin <namafile>\``,
    );
  }

  if (!folderName) folderName = "other";

  fileName = fileName.toLowerCase().replace(/[^a-z0-9\-_]/g, "");
  folderName = folderName.toLowerCase().replace(/[^a-z0-9\-_]/g, "");

  if (!fileName) {
    return m.reply(`❌ *GAGAL*\n\nNama file tidak valid`);
  }

  await m.react("🕕");

  try {
    const pluginsDir = path.join(process.cwd(), "plugins");
    const folderPath = path.join(pluginsDir, folderName);
    const filePath = path.join(folderPath, `${fileName}.js`);

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    if (fs.existsSync(filePath)) {
      await m.react("❌");
      return m.reply(
        `❌ *GAGAL*\n\n` +
          `File \`${fileName}.js\` sudah ada di folder \`${folderName}\`\n\n` +
          `💡 Gunakan \`${m.prefix}ganticode ${fileName} ${folderName}\` untuk mengganti code yang sudah ada`,
      );
    }

    fs.writeFileSync(filePath, code);

    const error = await checkPlugin(filePath);
    if (error) fs.unlinkSync(filePath);
    await m.react(error ? "❌" : "✅");
    return sendResult(
      m,
      sock,
      error
        ? `❌ *PLUGIN ERROR* (file dibatalkan)\n\n${error}`
        : `✅ *PLUGIN BISA DIMUAT*\n\n${folderName}/${fileName}.js sudah aktif.`,
    );
  } catch (error) {
    await m.react("☢");
    await m.reply(te(m.prefix, m.command, m.pushName));
  }
}

export { pluginConfig as config, handler };
