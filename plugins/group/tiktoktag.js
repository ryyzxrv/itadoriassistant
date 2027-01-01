import { getDatabase } from "../../src/lib/data/database.js";
import { normalizeTikTokHashtag } from "../../src/lib/features/tiktok-tag.js";

const pluginConfig = {
  name: "tiktoktag",
  alias: [],
  category: "group",
  description: "on [#tag] | off | set #tag | status — pengaturan hashtag TikTok",
  usage: ".tiktoktag [on [#hashtag]|off|set #hashtag|status]",
  example: ".tiktoktag on #margadpa",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: false,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

async function replyToCommand(m, sock, text) {
  return sock.sendMessage(m.chat, { text }, { quoted: m });
}

async function saveGroupSetting(m, sock, db, setting) {
  db.setGroup(m.chat, { tiktokTag: setting });
  if (await db.save()) return true;

  await replyToCommand(m, sock, "Pengaturan gagal disimpan. Silakan coba lagi sebentar.");
  return false;
}

async function handler(m, { sock }) {
  if (!m.isGroup) {
    return replyToCommand(m, sock, "Perintah ini hanya dapat digunakan di dalam grup.");
  }
  if (!m.isAdmin && !m.isOwner) {
    return replyToCommand(m, sock, "Maaf, hanya admin grup atau pemilik bot yang dapat mengatur fitur ini.");
  }

  const db = getDatabase();
  const groupData = db.getGroup(m.chat) || {};
  const setting = groupData.tiktokTag || { enabled: false, hashtag: "" };
  const args = m.args || [];
  const action = String(args[0] || "status").toLowerCase();
  const prefix = m.prefix || ".";

  if (action === "status") {
    const status = setting.enabled ? "aktif" : "nonaktif";
    const hashtag = setting.hashtag || "belum diatur";
    const setupHint = setting.enabled && !setting.hashtag
      ? `\nBelum ada hashtag untuk grup ini. Atur dengan: ${prefix}tiktoktag set #namahastag`
      : "";
    return replyToCommand(
      m,
      sock,
      `🔎 *Status Pemeriksa Hashtag TikTok*\n\n` +
        `Status: *${status}*\n` +
        `Hashtag grup: *${hashtag}*${setupHint}\n\n` +
        (setting.enabled
          ? `Jika caption berhasil diperiksa tetapi hashtag tidak ada, member non-admin mendapat warning.\n\n`
          : "") +
        `Gunakan ${prefix}tiktoktag on [#hashtag], ${prefix}tiktoktag off, atau ${prefix}tiktoktag set #hashtag.`,
    );
  }

  if (action === "on") {
    const hashtag = args[1] ? normalizeTikTokHashtag(args[1]) : setting.hashtag || "";
    if (args[1] && (!hashtag || args.length > 2)) {
      return replyToCommand(m, sock, `Format hashtag tidak valid. Contoh: ${prefix}tiktoktag on #margadpa`);
    }

    const updated = { ...setting, enabled: true, hashtag };
    if (!(await saveGroupSetting(m, sock, db, updated))) return;

    if (!hashtag) {
      return replyToCommand(
        m,
        sock,
        `✅ Pemeriksa hashtag TikTok sudah aktif untuk grup ini.\n` +
          `Hashtag belum diatur. Atur dengan: ${prefix}tiktoktag set #namahastag`,
      );
    }
    return replyToCommand(
      m,
      sock,
      `✅ Pemeriksa hashtag TikTok aktif untuk grup ini dengan hashtag *${hashtag}*.\n` +
        `Member non-admin akan mendapat warning jika caption video tidak memuat hashtag tersebut.`,
    );
  }

  if (action === "off") {
    if (!(await saveGroupSetting(m, sock, db, { ...setting, enabled: false }))) return;
    return replyToCommand(m, sock, "✅ Pemeriksa hashtag TikTok dinonaktifkan untuk grup ini.");
  }

  if (action === "set") {
    const hashtag = args[1] ? normalizeTikTokHashtag(args[1]) : null;
    if (!hashtag || args.length > 2) {
      return replyToCommand(m, sock, `Format hashtag tidak valid. Contoh: ${prefix}tiktoktag set #margadpa`);
    }

    if (!(await saveGroupSetting(m, sock, db, { ...setting, hashtag }))) return;
    return replyToCommand(
      m,
      sock,
      `✅ Hashtag grup berhasil diatur menjadi *${hashtag}*.\n` +
        `Member non-admin akan mendapat warning jika caption video tidak memuat hashtag tersebut.`,
    );
  }

  const directHashtag = normalizeTikTokHashtag(args[0]);
  if (directHashtag && args.length === 1) {
    if (
      !(await saveGroupSetting(m, sock, db, {
        ...setting,
        enabled: true,
        hashtag: directHashtag,
      }))
    ) return;
    return replyToCommand(
      m,
      sock,
      `✅ Pemeriksa hashtag TikTok aktif dengan hashtag grup *${directHashtag}*.\n` +
        `Member non-admin akan mendapat warning jika caption video tidak memuat hashtag tersebut.`,
    );
  }

  return replyToCommand(
    m,
    sock,
    `Perintah tidak dikenali. Gunakan:\n` +
      `• ${prefix}tiktoktag on [#hashtag]\n` +
      `• ${prefix}tiktoktag off\n` +
      `• ${prefix}tiktoktag set #hashtag\n` +
      `• ${prefix}tiktoktag status`,
  );
}

export { pluginConfig as config, handler };
