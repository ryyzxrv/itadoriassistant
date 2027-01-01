import axios from "axios";
import { ttdl, youtube, igdl, fbdown, twitter } from "btch-downloader";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { ItadoriRuntime } from "../system/bridge.js";

const MAX_MEDIA_BYTES = 50 * 1024 * 1024;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SOCIAL_DOMAINS = {
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.watch"],
  twitter: ["twitter.com", "x.com"],
};

function isPublicAddress(address) {
  const value = String(address || "").toLowerCase();
  const family = isIP(value);
  if (family === 4) {
    const octets = value.split(".").map(Number);
    const [a, b, c] = octets;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 0 || b === 168)) return false;
    if (a === 192 && b === 88 && c === 99) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (family === 6) {
    if (
      value === "::" ||
      value === "::1" ||
      value.startsWith("::ffff:") ||
      value.startsWith("64:ff9b:") ||
      /^f[cd]/.test(value) ||
      /^fe[89ab]/.test(value) ||
      value.startsWith("ff") ||
      value.startsWith("2001:db8:")
    ) {
      return false;
    }
    return true;
  }
  return false;
}

function normalizeHttpUrl(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Link media tidak valid.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Link harus berupa URL HTTP/HTTPS tanpa data login.");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Host link tidak diizinkan.");
  }
  return url;
}

async function getPublicAddress(url) {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const literalFamily = isIP(host);
  if (literalFamily) {
    if (!isPublicAddress(host)) throw new Error("Alamat IP privat atau khusus tidak diizinkan.");
    return { address: host, family: literalFamily };
  }

  const records = await lookup(host, { all: true, verbatim: true });
  const publicRecord = records.find((record) => isPublicAddress(record.address));
  if (!publicRecord) throw new Error("Host link tidak mengarah ke alamat publik.");
  return publicRecord;
}

async function downloadBufferFromUrl(rawUrl, referer = "") {
  let url = normalizeHttpUrl(rawUrl);
  for (let redirect = 0; redirect <= 5; redirect += 1) {
    const address = await getPublicAddress(url);
    const lookupPinned = (hostname, options, callback) => {
      const done = typeof options === "function" ? options : callback;
      if (hostname.toLowerCase() !== url.hostname.replace(/^\[|\]$/g, "").toLowerCase()) {
        return done(new Error("Host unduhan berubah saat koneksi."));
      }
      return done(null, address.address, address.family);
    };
    const response = await axios.get(url.toString(), {
      responseType: "arraybuffer",
      timeout: 45_000,
      maxContentLength: MAX_MEDIA_BYTES,
      maxBodyLength: MAX_MEDIA_BYTES,
      maxRedirects: 0,
      validateStatus: () => true,
      lookup: lookupPinned,
      headers: {
        "User-Agent": USER_AGENT,
        ...(referer ? { Referer: referer } : {}),
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.location;
      if (!location || redirect === 5) throw new Error("Terlalu banyak pengalihan pada link media.");
      url = normalizeHttpUrl(new URL(location, url).toString());
      continue;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Server media mengembalikan HTTP ${response.status}.`);
    }

    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    const buffer = Buffer.from(response.data);
    if (!buffer.length) throw new Error("File media kosong.");
    if (buffer.length > MAX_MEDIA_BYTES) throw new Error("File media melebihi batas 50 MB.");
    if (/text\/html|application\/json/.test(contentType)) {
      throw new Error("Link tidak mengembalikan file audio atau video.");
    }
    return { buffer, contentType };
  }
  throw new Error("Tidak berhasil mengikuti pengalihan link media.");
}

export function extractUrlFromText(text) {
  const raw = String(text || "").trim();
  const match = raw.match(/https?:\/\/[^\s<>()]+/i);
  if (!match) return { url: null, restText: raw };
  const url = match[0].replace(/[.,;!?]+$/, "");
  return {
    url,
    restText: raw.replace(match[0], "").replace(/\s+/g, " ").trim(),
  };
}

export function extractUrlFromMessage(m, rawText = "") {
  const primary = extractUrlFromText(rawText || m?.text || "");
  if (primary.url) return primary;

  const quoted = m?.quoted;
  const quotedMessage = quoted?.message || quoted?.msg || {};
  const candidates = [
    quoted?.text,
    quoted?.body,
    quoted?.caption,
    quotedMessage.conversation,
    quotedMessage.extendedTextMessage?.text,
    quotedMessage.extendedTextMessage?.canonicalUrl,
    quotedMessage.imageMessage?.caption,
    quotedMessage.videoMessage?.caption,
  ];
  for (const candidate of candidates) {
    const found = extractUrlFromText(candidate);
    if (found.url) return { url: found.url, restText: primary.restText };
  }
  return primary;
}

function getPlatform(url) {
  const host = normalizeHttpUrl(url).hostname.toLowerCase();
  for (const [platform, domains] of Object.entries(SOCIAL_DOMAINS)) {
    if (domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      return platform;
    }
  }
  return "direct";
}

function firstUrl(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return firstUrl(value[0]);
  return "";
}

async function resolveTikTok(url, mediaType) {
  const result = await ttdl(url);
  const candidate = mediaType === "audio"
    ? firstUrl(result?.audio) || result?.music || result?.play || firstUrl(result?.video)
    : firstUrl(result?.video) || result?.play || result?.hdplay;
  if (candidate) return { mediaUrl: candidate, title: result?.title || "TikTok" };
  throw new Error(`Media ${mediaType} tidak ditemukan pada link TikTok.`);
}

async function resolveYouTube(url, mediaType) {
  try {
    const result = await youtube(url);
    const mediaUrl = mediaType === "audio"
      ? result?.mp3 || result?.audio || result?.result?.mp3 || result?.link
      : result?.mp4 || result?.video || result?.result?.mp4 || result?.link;
    if (typeof mediaUrl === "string" && /^https?:\/\//i.test(mediaUrl)) {
      return { mediaUrl, title: result?.title || "YouTube" };
    }
  } catch (error) {
    console.warn(`[UrlAudioFetcher] YouTube provider utama gagal: ${error.message}`);
  }

  const fallback = await ItadoriRuntime.ytdl(url, mediaType === "audio" ? "mp3" : "mp4");
  if (fallback?.status && fallback?.dl) {
    return { mediaUrl: fallback.dl, title: fallback.title || "YouTube" };
  }
  throw new Error(`Gagal mengambil ${mediaType} dari link YouTube.`);
}

async function resolveInstagram(url) {
  const result = await igdl(url);
  const collection = Array.isArray(result) ? result : result?.result || result?.data || [];
  const first = Array.isArray(collection) ? collection[0] : collection;
  const mediaUrl = first?.url || first?.download_url || firstUrl(first);
  if (typeof mediaUrl === "string" && /^https?:\/\//i.test(mediaUrl)) {
    return { mediaUrl, title: "Instagram" };
  }
  throw new Error("Media tidak ditemukan pada link Instagram.");
}

async function resolveFacebook(url) {
  const result = await fbdown(url);
  const mediaUrl = result?.HD || result?.Normal_video || result?.hd || result?.sd || result?.url;
  if (typeof mediaUrl === "string" && /^https?:\/\//i.test(mediaUrl)) {
    return { mediaUrl, title: "Facebook" };
  }
  throw new Error("Media tidak ditemukan pada link Facebook.");
}

async function resolveTwitter(url) {
  const result = await twitter(url);
  const mediaUrl =
    result?.url?.[0]?.hd ||
    result?.url?.[0]?.sd ||
    result?.HD ||
    result?.SD ||
    (typeof result?.url === "string" ? result.url : null);
  if (typeof mediaUrl === "string" && /^https?:\/\//i.test(mediaUrl)) {
    return { mediaUrl, title: "X/Twitter" };
  }
  throw new Error("Media tidak ditemukan pada link X/Twitter.");
}

async function resolveMedia(url, mediaType) {
  const platform = getPlatform(url);
  if (platform === "tiktok") return resolveTikTok(url, mediaType);
  if (platform === "youtube") return resolveYouTube(url, mediaType);
  if (platform === "instagram") return resolveInstagram(url);
  if (platform === "facebook") return resolveFacebook(url);
  if (platform === "twitter") return resolveTwitter(url);
  return { mediaUrl: url, title: "Media URL" };
}

function guessExtension(contentType = "", url = "") {
  const source = `${contentType} ${url}`.toLowerCase();
  if (/ogg|opus/.test(source)) return "ogg";
  if (/mp4|m4a|aac/.test(source)) return "mp4";
  if (/wav/.test(source)) return "wav";
  if (/webm/.test(source)) return "webm";
  return "mp3";
}

async function fetchMediaFromUrl(rawUrl, mediaType) {
  const url = normalizeHttpUrl(rawUrl);
  const resolved = await resolveMedia(url.toString(), mediaType);
  const downloaded = await downloadBufferFromUrl(resolved.mediaUrl, resolved.referer || "");
  return {
    ...downloaded,
    ext: guessExtension(downloaded.contentType, resolved.mediaUrl),
    title: resolved.title || "Media",
  };
}

export function fetchAudioFromUrl(rawUrl) {
  return fetchMediaFromUrl(rawUrl, "audio");
}

export function fetchVideoFromUrl(rawUrl) {
  return fetchMediaFromUrl(rawUrl, "video");
}
