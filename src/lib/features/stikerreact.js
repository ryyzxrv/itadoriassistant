import axios from "axios";
import sharp from "sharp";
import { generateWAMessageContent, proto } from "@rexxhayanasidev/elaina-baileys";
import config from "../../../config.js";
import { addExifToWebp } from "../core/exif.js";

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const imageCache = new Map();

async function getSrtImage(url) {
  if (imageCache.has(url)) return imageCache.get(url);

  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 20_000,
    maxContentLength: MAX_SOURCE_BYTES,
  });
  const contentType = String(response.headers["content-type"] || "").toLowerCase();
  const buffer = Buffer.from(response.data);
  if (!contentType.startsWith("image/") || !buffer.length || buffer.length > MAX_SOURCE_BYTES) {
    throw new Error(`Sumber SRT bukan gambar yang valid: ${url}`);
  }

  imageCache.set(url, buffer);
  return buffer;
}

async function fetchRandomSrtImage() {
  const urls = Array.isArray(config.stikerReact?.srtImages)
    ? [...new Set(config.stikerReact.srtImages.filter((url) => /^https?:\/\//i.test(url)))]
    : [];
  if (!urls.length) throw new Error("Koleksi gambar SRT belum dikonfigurasi.");

  for (let index = urls.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [urls[index], urls[swapIndex]] = [urls[swapIndex], urls[index]];
  }
  const errors = [];
  for (const url of urls) {
    try {
      return await getSrtImage(url);
    } catch (error) {
      errors.push(error.message);
    }
  }

  throw new Error(`Semua sumber gambar SRT gagal diunduh: ${errors.join(" | ")}`);
}

async function createSticker(imageBuffer) {
  const webp = await sharp(imageBuffer, { failOn: "none" })
    .rotate()
    .resize(512, 512, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 82 })
    .toBuffer();

  return addExifToWebp(webp, {
    packname: config.sticker?.packname,
    author: config.sticker?.author,
  });
}

// Stiker ditempel sebagai reaksi di pesan command, bukan dikirim sebagai chat baru
async function sendSticker(sock, m, stickerBuffer, premium) {
  const type = proto.MessageAssociation?.AssociationType?.STICKER_ANNOTATION;
  if (type === undefined) {
    throw new Error("Library Baileys ini belum mendukung reaksi stiker (STICKER_ANNOTATION tidak ada).");
  }

  const content = await generateWAMessageContent(
    { sticker: stickerBuffer },
    { upload: sock.waUploadToServer },
  );
  if (premium) content.stickerMessage.premium = 1;
  content.messageContextInfo = {
    messageAssociation: { associationType: type, parentMessageKey: m.key },
  };

  return sock.relayMessage(m.chat, content, {});
}

export async function sendStikerReact(m, sock, db) {
  const command = String(m.command || "").toLowerCase();
  if (!m.isGroup || !command || command === "stikerreact" || command === "stickerreact") {
    return;
  }

  const globalEnabled = db.setting("stikerReactGlobal") ?? true;
  const groupConfig = db.getGroup(m.chat)?.stikerReact || {};
  if (!globalEnabled || groupConfig.enabled === false) return;

  const imageBuffer = await fetchRandomSrtImage();
  const stickerBuffer = await createSticker(imageBuffer);
  await sendSticker(sock, m, stickerBuffer, groupConfig.premium === true);
}
