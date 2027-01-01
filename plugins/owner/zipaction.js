/**
 * Deteksi otomatis: kalau owner kirim file .zip (tanpa command apa pun), bot
 * langsung nawarin mau diapain — Add Plugin atau Replace Bot — lewat tombol.
 * File zip-nya di-cache sebentar (5 menit) di memori, dipakai lagi saat
 * tombolnya dipencet (karena quick_reply cuma ngirim teks, bukan dokumennya).
 */
import { generateWAMessageFromContent, prepareWAMessageMedia } from "@rexxhayanasidev/elaina-baileys";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";
import { replaceFromZip, sendRestartButton } from "./replacebot.js";
import { addPluginsFromZip, sendResult } from "./addplugin.js";

const pluginConfig = {
  name: "zipaction",
  alias: [],
  category: "owner",
  description: "(internal) tombol lanjutan setelah owner kirim file zip",
  usage: ".zipaction <addplugin/replacebot>",
  example: ".zipaction addplugin",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

const CACHE_TTL = 5 * 60 * 1000;
const zipCache = new Map(); // sender -> { buffer, expires }

export function cacheZip(sender, buffer) {
  zipCache.set(sender, { buffer, expires: Date.now() + CACHE_TTL });
}

/** Dipanggil dari handler.js tiap kali owner (chat pribadi) kirim dokumen .zip. */
export async function offerZipAction(m, sock) {
  const buffer = await m.download().catch(() => null);
  if (!buffer) return;
  cacheZip(m.sender, buffer);

  const media = await prepareWAMessageMedia(
    { image: { url: getRandomFeatureThumb() } },
    { upload: sock.waUploadToServer },
  ).catch(() => ({}));
  const msg = generateWAMessageFromContent(
    m.chat,
    {
      interactiveMessage: {
        body: { text: "📦 Zip ini mau diapain? (berlaku 5 menit)" },
        header: { hasMediaAttachment: true, ...media },
        nativeFlowMessage: {
          buttons: [
            { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "➕ Add Plugin", id: `${m.prefix}zipaction addplugin` }) },
            { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: "♻️ Replace Bot", id: `${m.prefix}zipaction replacebot` }) },
          ],
        },
      },
    },
    { quoted: m, userJid: sock.user.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

async function handler(m, { sock }) {
  const cached = zipCache.get(m.sender);
  if (!cached || cached.expires < Date.now()) {
    zipCache.delete(m.sender);
    return m.reply("❌ Zip-nya sudah kedaluwarsa (lebih dari 5 menit). Kirim ulang file zip-nya.");
  }

  const action = (m.args || [])[0]?.toLowerCase();
  await m.react("🕕");

  try {
    if (action === "addplugin") {
      const { added, failed } = await addPluginsFromZip(cached.buffer);
      const lines = [
        added.length ? `✅ *${added.length} plugin aktif:*\n${added.map((f) => `• ${f}`).join("\n")}` : "",
        failed.length ? `❌ *${failed.length} gagal:*\n${failed.map((f) => `• ${f.file} — ${f.error.slice(0, 150)}`).join("\n")}` : "",
      ].filter(Boolean).join("\n\n");
      await m.react(failed.length && !added.length ? "❌" : "✅");
      await sendResult(m, sock, lines || "❌ Tidak ada plugin yang ditambahkan.");
    } else if (action === "replacebot") {
      const { count, backup } = await replaceFromZip(cached.buffer);
      await m.react("✅");
      await sendRestartButton(m, sock, `✅ ${count} file diganti.\nBackup: ${backup}`);
    } else {
      await m.react("❌");
      return m.reply("❌ Pilihan tidak dikenal.");
    }
  } catch (error) {
    await m.react("❌");
    await m.reply(error.message || "❌ Gagal memproses zip.");
  } finally {
    zipCache.delete(m.sender);
  }
}

export default { config: pluginConfig, handler };
