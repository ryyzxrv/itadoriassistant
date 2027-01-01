/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";

const pluginConfig = {
  name: "antinoviewonce",
  alias: ["antinovo", "wajibvo", "antifotobiasa"],
  category: "group",
  description: "Hapus foto/video yang dikirim non-admin kalau BUKAN sekali lihat",
  usage: ".antinoviewonce <on/off>",
  example: ".antinoviewonce on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  isBotAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function checkAntiNoViewOnce(m, sock, db) {
  if (!m.isGroup) return false;
  if (m.isAdmin || m.isOwner || m.fromMe) return false;

  const groupData = db.getGroup(m.chat) || {};
  if (!groupData.antinoviewonce) return false;

  const isPhotoOrVideo = m.isImage || m.isVideo;
  if (!isPhotoOrVideo || m.isViewOnce) return false;

  try {
    await sock.sendMessage(m.chat, { delete: m.key });
  } catch { }

  await sock.sendMessage(m.chat, {
    image: { url: getRandomFeatureThumb() },
    caption:
      `⚠ *AntiNoViewOnce* — Foto/video dari @${m.sender.split("@")[0]} dihapus.\n` +
      `> Wajib kirim sebagai *sekali lihat* di grup ini.`,
    mentions: [m.sender],
  });

  return true;
}

async function handler(m) {
  const db = getDatabase();
  const action = (m.args || [])[0]?.toLowerCase();
  const groupData = db.getGroup(m.chat) || {};

  if (!action) {
    const status = groupData.antinoviewonce ? "✅ ON" : "❌ OFF";
    return m.reply(
      `👁️ *AntiNoViewOnce*\n\n` +
        `> Status: *${status}*\n` +
        `> Foto/video yang BUKAN sekali lihat dari non-admin akan dihapus otomatis.\n\n` +
        `> \`.antinoviewonce on\` / \`.antinoviewonce off\``,
    );
  }

  if (action === "on") {
    db.setGroup(m.chat, { antinoviewonce: true });
    m.react("✅");
    return m.reply(`✅ *AntiNoViewOnce diaktifkan*\n> Admin & bot tetap bebas kirim foto/video biasa.`);
  }

  if (action === "off") {
    db.setGroup(m.chat, { antinoviewonce: false });
    m.react("❌");
    return m.reply(`❌ *AntiNoViewOnce dinonaktifkan*`);
  }

  return m.reply(`❌ Gunakan \`.antinoviewonce on\` atau \`.antinoviewonce off\``);
}

export { pluginConfig as config, handler, checkAntiNoViewOnce };
