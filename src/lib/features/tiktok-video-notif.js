import axios from "axios";
import { getDatabase } from "../data/database.js";
import { logger } from "../core/logger.js";
import { fetchTikTokThumbnail } from "../../../plugins/download/tiktok.js";

const API_URL = "https://apiii-xrina.my.id/stalker/stalk-tiktok";
const inFlightRequests = new Map();
const processingGroups = new Set();

export function normalizeTikTokUsername(input) {
  let value = String(input || "").trim();
  const profileMatch = value.match(/(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([^/?#\s]+)/i);
  if (profileMatch) value = profileMatch[1];
  value = value.replace(/^@/, "").toLowerCase();
  return /^[a-z0-9._]{1,24}$/.test(value) ? value : null;
}

async function fetchLatestVideo(username) {
  const key = username.toLowerCase();
  if (inFlightRequests.has(key)) return inFlightRequests.get(key);

  const request = axios
    .get(API_URL, {
      params: { username },
      timeout: 20000,
      headers: { Accept: "application/json" },
    })
    .then(({ data }) => {
      if (data?.status !== true || !data?.data) {
        throw new Error(data?.message || data?.msg || "Respons API tidak valid.");
      }

      const returnedUsername = normalizeTikTokUsername(data.data.username);
      if (returnedUsername && returnedUsername !== key) {
        throw new Error("API mengembalikan akun yang berbeda.");
      }

      const latest = data.data.latestVideo;
      if (!latest || !latest.id) return null;

      const videoId = String(latest.id);
      const createTime = Number(latest.createTime);
      const url = `https://www.tiktok.com/@${encodeURIComponent(username)}/video/${encodeURIComponent(videoId)}`;

      return {
        id: videoId,
        title: String(latest.desc || "").replace(/\s+/g, " ").trim() || "Tanpa keterangan",
        createTime: Number.isFinite(createTime) ? createTime : null,
        duration: Number(latest.duration) || 0,
        likes: Number(latest.likes) || 0,
        plays: Number(latest.plays) || 0,
        thumbnailUrl:
          (typeof latest.cover === "string" && latest.cover) ||
          (typeof latest.thumbnail === "string" && latest.thumbnail) ||
          null,
        url,
      };
    })
    .finally(() => inFlightRequests.delete(key));

  inFlightRequests.set(key, request);
  return request;
}

function getGroupNotificationSetting(group) {
  const setting = group?.notifVt || {};
  return {
    enabled: Boolean(setting.enabled),
    username: normalizeTikTokUsername(setting.username),
    lastVideoId: String(setting.lastVideoId || ""),
  };
}

async function saveGroupSetting(db, jid, previous, next) {
  db.setGroup(jid, { notifVt: next });
  if (await db.save()) return;

  db.setGroup(jid, { notifVt: previous });
  throw new Error("Pengaturan notifikasi TikTok gagal disimpan.");
}

function formatUploadTime(createTime) {
  if (!createTime) return "Tanggal tidak tersedia";
  const date = new Date(createTime * 1000);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

function buildAnnouncement(username, video) {
  const title = video.title.length > 350 ? `${video.title.slice(0, 347)}...` : video.title;
  const stats = [
    video.duration ? `⏱️ ${video.duration} dtk` : null,
    video.likes ? `❤️ ${video.likes.toLocaleString("id-ID")}` : null,
    video.plays ? `👀 ${video.plays.toLocaleString("id-ID")}` : null,
  ]
    .filter(Boolean)
    .join("  •  ");
  return (
    `╭━━━〔 ✨ VIDEO BARU DI TIKTOK 〕━━━╮\n` +
    `│ 👤 Kreator: @${username}\n` +
    `│ 💬 Caption: ${title}\n` +
    (stats ? `│ ${stats}\n` : "") +
    `│ 🕒 Diunggah: ${formatUploadTime(video.createTime)}\n` +
    `╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯\n\n` +
    `▶️ *Tonton videonya:*\n${video.url}\n\n` +
    `_✦ Itadori Assistant • TikTok Update_`
  );
}

async function getVideoThumbnail(video) {
  if (video.thumbnailAttempted) return video.thumbnailUrl || null;
  video.thumbnailAttempted = true;
  if (video.thumbnailUrl) return video.thumbnailUrl;
  try {
    video.thumbnailUrl = await fetchTikTokThumbnail(video.url);
  } catch (error) {
    video.thumbnailUrl = null;
    logger.warn("TikTokNotif", `Cover video ${video.id} tidak tersedia: ${error.message}`);
  }
  return video.thumbnailUrl;
}

async function processGroupVideo(sock, jid, username, video) {
  const lockKey = `${jid}:${video?.id || "empty"}`;
  if (processingGroups.has(lockKey)) return "tidak-ada-perubahan";
  processingGroups.add(lockKey);
  try {
    const db = getDatabase();
    const group = db.getGroup(jid);
    const current = getGroupNotificationSetting(group);
    if (!current.enabled || current.username !== username) return "diabaikan";
    if (!video) return "kosong";
    if (current.lastVideoId === video.id) return "tidak-ada-perubahan";

    const original = group.notifVt || {};
    // First check establishes a baseline; older content is never announced.
    if (!current.lastVideoId) {
      const baseline = { ...original, enabled: true, username, lastVideoId: video.id };
      await saveGroupSetting(db, jid, original, baseline);
      return "baseline";
    }

    // Commit lastVideoId only after WhatsApp accepts the announcement. If delivery
    // fails, the next scheduled run can retry instead of silently losing the video.
    try {
      const caption = buildAnnouncement(username, video);
      const thumbnailUrl = await getVideoThumbnail(video);
      if (thumbnailUrl) {
        try {
          await sock.sendMessage(jid, { image: { url: thumbnailUrl }, caption });
        } catch (error) {
          logger.warn("TikTokNotif", `Gagal mengirim cover ke ${jid}; mengirim teks saja: ${error.message}`);
          await sock.sendMessage(jid, { text: caption });
        }
      } else {
        await sock.sendMessage(jid, { text: caption });
      }
    } catch (error) {
      logger.error("TikTokNotif", `Gagal mengirim pengumuman ke ${jid}: ${error.message}`);
      return "gagal-kirim";
    }

    const latestGroup = db.getGroup(jid) || {};
    const latestSetting = getGroupNotificationSetting(latestGroup);
    // Respect a username change/off action that happened during delivery.
    if (!latestSetting.enabled || latestSetting.username !== username) return "diabaikan";
    const committed = { ...(latestGroup.notifVt || {}), enabled: true, username, lastVideoId: video.id };
    await saveGroupSetting(db, jid, latestGroup.notifVt || {}, committed);
    return "diumumkan";
  } finally {
    processingGroups.delete(lockKey);
  }
}

export async function checkTikTokVideoForGroup(sock, jid) {
  const db = getDatabase();
  const setting = getGroupNotificationSetting(db.getGroup(jid));
  if (!setting.enabled) return "nonaktif";
  if (!setting.username) return "username-belum-diatur";

  const video = await fetchLatestVideo(setting.username);
  return processGroupVideo(sock, jid, setting.username, video);
}

export async function checkEnabledTikTokVideoGroups(sock) {
  const db = getDatabase();
  const targets = new Map();

  for (const [jid, group] of Object.entries(db.getAllGroups())) {
    if (!(jid || group?.jid || "").endsWith("@g.us")) continue;
    const setting = getGroupNotificationSetting(group);
    if (!setting.enabled || !setting.username) continue;

    const key = setting.username.toLowerCase();
    if (!targets.has(key)) targets.set(key, []);
    targets.get(key).push({ jid: group.jid || jid, username: setting.username });
  }

  for (const [username, groups] of targets) {
    try {
      const video = await fetchLatestVideo(username);
      for (const group of groups) {
        try {
          await processGroupVideo(sock, group.jid, group.username, video);
        } catch (error) {
          logger.error("TikTokNotif", `Gagal memproses grup ${group.jid}: ${error.message}`);
        }
      }
    } catch (error) {
      logger.error("TikTokNotif", `Gagal memeriksa akun @${username}: ${error.message}`);
    }

  }
}
