import { fetchTikTokPreview } from "../../../plugins/download/tiktok.js";
import { issueAutomaticGroupWarning } from "./group-warning.js";

const TIKTOK_URL_PATTERN =
  /https?:\/\/(?:www\.)?(?:vt\.|vm\.|m\.)?tiktok\.com\/[^\s<>]+/gi;

function extractTikTokUrl(text) {
  const match = String(text || "").match(TIKTOK_URL_PATTERN)?.[0];
  if (!match) return null;

  const url = match.replace(/[),.!?;:}\]]+$/g, "");
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return /^(?:www\.)?(?:(?:vt|vm|m)\.)?tiktok\.com$/.test(hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeTikTokHashtag(value) {
  const input = String(value || "").trim();
  const normalized = input.startsWith("#") ? input.slice(1) : input;
  if (!/^[\p{L}\p{N}_]+$/u.test(normalized)) return null;
  return `#${normalized.toLowerCase()}`;
}

function includesHashtag(text, hashtag) {
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])${escapeRegExp(hashtag)}(?![\\p{L}\\p{N}_])`,
    "iu",
  );
  return pattern.test(text);
}

export async function handleTikTokTagCheck(m, sock, db) {
  if (!m?.isGroup || m.fromMe || m.isBot || !m.body) return;

  try {
    const groupData = db.getGroup(m.chat) || {};
    const setting = groupData.tiktokTag;
    const hashtag = normalizeTikTokHashtag(setting?.hashtag);
    if (setting?.enabled !== true || !hashtag) return;

    const url = extractTikTokUrl(m.body);
    if (!url) return;

    const preview = await fetchTikTokPreview(url);
    if (!preview) return;
    const title = String(preview.title || "").trim();
    const found = Boolean(title) && includesHashtag(title, hashtag);
    const shortenedTitle =
      title.length > 300 ? `${title.slice(0, 297).trimEnd()}...` : title || "Caption tidak tersedia";
    const resultHeader = !title
      ? `╭─〔 ⚠️ HASHTAG TIDAK DAPAT DIPERIKSA 〕─╮\n│ 🔖 Caption video tidak tersedia; warning tidak diberikan.`
      : found
        ? `╭─〔 ✅ HASHTAG DITEMUKAN 〕─╮\n│ 🔖 ${hashtag} ada di video TikTok.`
        : `╭─〔 ❌ HASHTAG TIDAK DITEMUKAN 〕─╮\n│ 🔖 ${hashtag} tidak ada di video TikTok.`;

    const caption =
      `${resultHeader}\n` +
      `│ 🎬 Judul/keterangan: ${shortenedTitle}\n` +
      `│ 🔗 Video: ${url}\n` +
      `╰─ ✨ Itadori Assistant ✨`;
    if (preview.thumbnailUrl) {
      try {
        await sock.sendMessage(
          m.chat,
          { image: { url: preview.thumbnailUrl }, caption },
          { quoted: m },
        );
      } catch (error) {
        console.warn(`[TikTokTag] Gagal mengirim preview: ${error.message}`);
        await sock.sendMessage(m.chat, { text: caption }, { quoted: m });
      }
    } else {
      await sock.sendMessage(m.chat, { text: caption }, { quoted: m });
    }

    if (title && !found) {
      await issueAutomaticGroupWarning(
        m,
        sock,
        db,
        m.sender,
        `Hashtag wajib ${hashtag} tidak ditemukan pada video TikTok.`,
      );
    }
  } catch (error) {
    console.warn(`[TikTokTag] Gagal memeriksa hashtag atau memberi warning: ${error.message}`);
  }
}
