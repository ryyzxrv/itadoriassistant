import { getDatabase } from "../../src/lib/data/database.js";
import {
  checkTikTokVideoForGroup,
  normalizeTikTokUsername,
} from "../../src/lib/features/tiktok-video-notif.js";
import { logger } from "../../src/lib/core/logger.js";

const pluginConfig = {
  name: "notifvt",
  alias: [],
  category: "group",
  description: "on [@username] | off | set @username | status | cek",
  usage: ".notifvt [on [@username]|off|set @username|status|cek]",
  example: ".notifvt on @rayvenv",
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

async function saveSetting(m, sock, db, setting) {
  db.setGroup(m.chat, { notifVt: setting });
  if (await db.save()) return true;

  await replyToCommand(m, sock, "Pengaturan gagal disimpan. Silakan coba lagi sebentar.");
  return false;
}

async function checkAfterConfiguration(sock, jid, setting) {
  if (!setting.enabled || !setting.username) return null;
  try {
    return await checkTikTokVideoForGroup(sock, jid);
  } catch (error) {
    logger.error("TikTokNotif", `Pemeriksaan awal gagal untuk ${jid}: ${error.message}`);
    return "gagal";
  }
}

function cleanSetting(group) {
  return {
    enabled: Boolean(group?.notifVt?.enabled),
    username: normalizeTikTokUsername(group?.notifVt?.username) || "",
    lastVideoId: String(group?.notifVt?.lastVideoId || ""),
  };
}

async function handler(m, { sock }) {
  if (!m.isGroup) {
    return replyToCommand(m, sock, "Perintah ini hanya dapat digunakan di dalam grup.");
  }
  if (!m.isAdmin && !m.isOwner) {
    return replyToCommand(m, sock, "Maaf, hanya admin grup atau pemilik bot yang dapat mengatur fitur ini.");
  }

  const db = getDatabase();
  const group = db.getGroup(m.chat) || {};
  const setting = cleanSetting(group);
  const args = m.args || [];
  const action = String(args[0] || "status").toLowerCase();
  const prefix = m.prefix || ".";

  if (action === "status") {
    return replyToCommand(
      m,
      sock,
      `🔎 *Status Notifikasi Video TikTok*\n\n` +
        `Status: *${setting.enabled ? "aktif" : "nonaktif"}*\n` +
        `Akun: *${setting.username ? `@${setting.username}` : "belum diatur"}*\n` +
        `Pemeriksaan: setiap 15 menit\n\n` +
        `Gunakan ${prefix}notifvt on [@username], ${prefix}notifvt off, atau ${prefix}notifvt set @username.`,
    );
  }

  if (action === "on" || action === "set") {
    const suppliedUsername = args[1] ? normalizeTikTokUsername(args[1]) : null;
    if ((args[1] && !suppliedUsername) || args.length > 2 || (action === "set" && !suppliedUsername)) {
      return replyToCommand(
        m,
        sock,
        `Format username tidak valid. Contoh: ${prefix}notifvt ${action} @rayvenv`,
      );
    }

    const username = suppliedUsername || setting.username;
    const next = {
      ...setting,
      enabled: action === "on" ? true : setting.enabled,
      username: username || "",
      lastVideoId: suppliedUsername && suppliedUsername !== setting.username ? "" : setting.lastVideoId,
    };
    if (!(await saveSetting(m, sock, db, next))) return;
    const checkResult = await checkAfterConfiguration(sock, m.chat, next);

    if (action === "set") {
      return replyToCommand(
        m,
        sock,
        `✅ Akun TikTok grup ini diatur ke *@${username}*.` +
          `${next.enabled ? "\nPemeriksaan video baru aktif." : ""}` +
          `${checkResult === "baseline" ? "\nVideo terbaru dicatat sebagai patokan tanpa mengumumkan video lama." : ""}` +
          `${checkResult === "diumumkan" ? "\nVideo baru ditemukan dan diumumkan ke grup." : ""}` +
          `${checkResult === "gagal" ? "\nPemeriksaan awal gagal; sistem akan mencoba lagi secara berkala." : ""}`,
      );
    }
    if (!username) {
      return replyToCommand(
        m,
        sock,
        `✅ Notifikasi TikTok diaktifkan untuk grup ini.\n` +
          `Akun belum diatur. Atur dengan: ${prefix}notifvt set @username`,
      );
    }
    return replyToCommand(
      m,
      sock,
      `✅ Notifikasi video TikTok aktif untuk *@${username}*.\n` +
        `${checkResult === "baseline"
          ? "Video terbaru dicatat sebagai patokan tanpa mengirim pengumuman lama."
          : checkResult === "diumumkan"
            ? "Video baru ditemukan dan diumumkan ke grup."
            : checkResult === "gagal"
              ? "Pemeriksaan awal gagal; sistem akan mencoba lagi secara berkala."
              : "Pemeriksaan awal selesai."}`,
    );
  }

  if (action === "off") {
    if (args.length > 1) {
      return replyToCommand(m, sock, `Gunakan ${prefix}notifvt off tanpa username.`);
    }
    if (!(await saveSetting(m, sock, db, { ...setting, enabled: false }))) return;
    return replyToCommand(m, sock, "✅ Notifikasi video TikTok dinonaktifkan untuk grup ini.");
  }

  if (action === "cek") {
    if (args.length > 1) {
      return replyToCommand(m, sock, `Gunakan ${prefix}notifvt cek tanpa username.`);
    }
    try {
      const result = await checkTikTokVideoForGroup(sock, m.chat);
      if (result === "nonaktif") {
        return replyToCommand(m, sock, `Notifikasi belum aktif. Aktifkan dengan ${prefix}notifvt on.`);
      }
      if (result === "username-belum-diatur") {
        return replyToCommand(m, sock, `Akun belum diatur. Gunakan ${prefix}notifvt set @username.`);
      }
      if (result === "baseline") {
        return replyToCommand(m, sock, "✅ Pemeriksaan berhasil. Video terbaru dicatat sebagai patokan; tidak ada pengumuman untuk video lama.");
      }
      if (result === "diumumkan") {
        return replyToCommand(m, sock, "✅ Video baru ditemukan dan diumumkan ke grup.");
      }
      if (result === "kosong") {
        return replyToCommand(m, sock, "Belum ada data video terbaru untuk akun ini.");
      }
      if (result === "gagal-kirim") {
        return replyToCommand(m, sock, "Video baru terdeteksi, tetapi pengumuman gagal dikirim.");
      }
      return replyToCommand(m, sock, "✅ Pemeriksaan selesai. Belum ada video baru.");
    } catch (error) {
      logger.error("TikTokNotif", `Pemeriksaan manual gagal untuk ${m.chat}: ${error.message}`);
      return replyToCommand(m, sock, "Pemeriksaan gagal. Layanan TikTok mungkin sedang bermasalah; coba lagi nanti.");
    }
  }

  return replyToCommand(
    m,
    sock,
    `Perintah tidak dikenali. Gunakan:\n` +
      `• ${prefix}notifvt on [@username]\n` +
      `• ${prefix}notifvt off\n` +
      `• ${prefix}notifvt set @username\n` +
      `• ${prefix}notifvt status\n` +
      `• ${prefix}notifvt cek`,
  );
}

export { pluginConfig as config, handler };
