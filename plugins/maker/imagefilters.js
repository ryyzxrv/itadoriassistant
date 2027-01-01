import { ItadoriRuntime } from "../../src/lib/system/bridge.js";
import axios from "axios";

const FILTERS = {
  toanime: { title: "Anime illustration", route: "toanime" },
  tobabi: { title: "Pig ears & nose", route: "tobabi" },
  tobersama: { title: "Foto bersama artis", route: "tobersama", artist: true },
  tobersamav2: { title: "Foto bersama", route: "tobersamav2", twoImages: true },
  toblonde: { title: "Rambut blonde", route: "toblonde" },
  tobotak: { title: "Botak", route: "tobotak" },
  tobrewok: { title: "Jenggot & kumis", route: "tobrewok" },
  tochibi: { title: "Gaya chibi", route: "tochibi" },
  todpr: { title: "Gaya DPR", route: "todpr" },
  todubai: { title: "Di Dubai", route: "todubai" },
  tofigura: { title: "Figur skala 1/7", route: "tofigura" },
  tofigurav2: { title: "Memegang figur 1/7", route: "tofigurav2" },
  tofigurav3: { title: "Figur 1/7 bersama karakter", route: "tofigurav3" },
  toghibli: { title: "Gaya anime Ghibli", route: "toghibli" },
  togura: { title: "Bersama Gura", route: "togura" },
  tojapanese: { title: "Poster Jepang", route: "tojapanese" },
  tojepang: { title: "Di Jepang", route: "tojepang" },
  tokacamata: { title: "Kacamata realistis", route: "tokacamata" },
  tokamboja: { title: "Di Kamboja", route: "tokamboja" },
  tolego: { title: "Gaya LEGO", route: "tolego" },
  toliquor: { title: "Memegang minuman", route: "toliquor" },
  tomaid: { title: "Gaya maid", route: "tomaid" },
  tomangu: { title: "Vibe lagu Mangu", route: "tomangu" },
  tomaya: { title: "Peradaban Maya", route: "tomaya" },
  tomekah: { title: "Di Makkah", route: "tomekah" },
  tomirror: { title: "Mirror + iPhone", route: "tomirror" },
  tomoai: { title: "Patung Moai", route: "tomoai" },
  tomonyet: { title: "Karakter monyet", route: "tomonyet" },
  topacar: { title: "Dengan pasangan", route: "topacar" },
  topacarv2: { title: "Dengan pasangan v2", route: "topacarv2" },
  topeci: { title: "Memakai peci", route: "topeci" },
  topejabat: { title: "Gaya pejabat Indonesia", route: "topejabat" },
  topiramida: { title: "Di piramida", route: "topiramida" },
  topolaroid: { title: "Gaya Polaroid", route: "topolaroid" },
  topunk: { title: "Gaya punk", route: "topunk" },
  toreal: { title: "Gaya realistis", route: "toreal" },
  toroblox: { title: "Karakter Roblox", route: "toroblox" },
  toroh: { title: "Bersama sosok roh", route: "toroh" },
  tosad: { title: "Momen sedih", route: "tosad" },
  tosatan: { title: "Tema fantasi Satan", route: "tosatan" },
  tosdmtinggi: { title: "Poster grayscale", route: "tosdmtinggi" },
  tosingapura: { title: "Di Singapura", route: "tosingapura" },
  tostreetwear: { title: "Gaya streetwear", route: "tostreetwear" },
  totato: { title: "Tato", route: "totato" },
  totrain: { title: "Di samping kereta", route: "totrain" },
  totua: { title: "Tampilan lebih tua", route: "totua" },
  toturky: { title: "Di Turki", route: "toturky" },
  tounderground: { title: "Gaya underground", route: "tounderground" },
  toviking: { title: "Gaya Viking", route: "toviking" },
  tovintage: { title: "Gaya vintage", route: "tovintage" },
  tozombie: { title: "Gaya zombie", route: "tozombie" },
  tohijab: { title: "Memakai hijab", route: "tohijab" },
};

const pluginConfig = {
  name: Object.keys(FILTERS),
  alias: [],
  category: "maker",
  description: "Filter dan transformasi gaya foto",
  usage: ".toanime (kirim/reply foto)",
  example: ".toanime",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_RESULT_BYTES = 20 * 1024 * 1024;
const PENDING_IMAGE_TTL = 10 * 60 * 1000;
const pendingSecondImage = new Map();
const API_BASE = "https://api-faa.my.id/faa";

function getImageMime(message) {
  return String(
    message?.mimetype ||
      message?.msg?.mimetype ||
      message?.message?.imageMessage?.mimetype ||
      message?.raw?.message?.imageMessage?.mimetype ||
      "",
  )
    .split(";")[0]
    .trim()
    .toLowerCase();
}

function getImageLength(message) {
  const raw =
    message?.fileLength ??
    message?.msg?.fileLength ??
    message?.message?.imageMessage?.fileLength ??
    0;
  const length = Number(raw?.toString?.() ?? raw);
  return Number.isFinite(length) ? length : 0;
}

function getImageTarget(m) {
  return [m.quoted, m].find((item) => getImageMime(item).startsWith("image/")) || null;
}

async function downloadImage(m, target, sock) {
  if (!target) {
    throw new Error(`Kirim foto dengan caption \`${m.prefix}${m.command}\` atau reply foto.`);
  }
  const mime = getImageMime(target);
  if (!mime.startsWith("image/")) {
    throw new Error("Media harus berupa gambar.");
  }
  if (getImageLength(target) > MAX_IMAGE_BYTES) {
    throw new Error("Ukuran gambar maksimal 12 MB.");
  }

  let buffer;
  if (typeof target.download === "function") {
    buffer = await target.download();
  } else if (target === m && typeof m.download === "function") {
    buffer = await m.download();
  } else if (typeof sock?.downloadMediaMessage === "function") {
    buffer = await sock.downloadMediaMessage(target);
  }
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new Error("Gagal mengunduh gambar. Coba kirim atau reply ulang.");
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Ukuran gambar maksimal 12 MB.");
  }
  return { buffer, mime };
}

function extensionForMime(mime) {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

async function uploadImage(buffer, mime) {
  const filename = `filter_${Date.now()}.${extensionForMime(mime)}`;
  const url = await ItadoriRuntime.uploadToTmpFilesOrg(buffer, filename);
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) {
    throw new Error("Uploader tidak menghasilkan URL gambar yang valid.");
  }
  return url;
}

function decodeJsonOrText(buffer) {
  const text = buffer.toString("utf8").trim();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function findImageValue(value, depth = 0) {
  if (depth > 5 || value == null) return null;
  if (typeof value === "string") {
    const text = value.trim();
    if (/^https?:\/\/\S+$/i.test(text) || /^data:image\//i.test(text)) return text;
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findImageValue(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof value !== "object") return null;

  const keys = [
    "image",
    "imageUrl",
    "image_url",
    "img",
    "url",
    "result_url",
    "download_url",
    "download",
    "link",
    "output",
    "base64",
  ];
  for (const key of keys) {
    if (value[key] !== undefined) {
      if (key === "base64" && typeof value[key] === "string") {
        return value[key];
      }
      const found = findImageValue(value[key], depth + 1);
      if (found) return found;
    }
  }
  for (const key of ["result", "data", "response"]) {
    if (value[key] !== undefined) {
      const found = findImageValue(value[key], depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function getApiError(value, status) {
  if (typeof value === "object" && value) {
    const message = value.message || value.msg || value.error || value.reason;
    if (message) return String(message);
  }
  if (typeof value === "string" && value && !/^https?:\/\//i.test(value)) {
    return value.slice(0, 250);
  }
  return `API mengembalikan HTTP ${status}.`;
}

function hasImageSignature(buffer) {
  return (
    (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
    (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
    (buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP") ||
    (buffer.length >= 6 && /^GIF8[79]a$/.test(buffer.toString("ascii", 0, 6)))
  );
}

async function downloadResultUrl(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxContentLength: MAX_RESULT_BYTES,
    maxBodyLength: MAX_RESULT_BYTES,
  });
  const mime = String(response.headers["content-type"] || "").toLowerCase();
  const buffer = Buffer.from(response.data);
  if (!mime.startsWith("image/") && !hasImageSignature(buffer)) {
    throw new Error("URL hasil API tidak berisi gambar.");
  }
  if (!buffer.length || buffer.length > MAX_RESULT_BYTES) {
    throw new Error("Ukuran gambar hasil API tidak valid.");
  }
  return buffer;
}

async function extractResultImage(response, depth = 0) {
  if (depth > 2) throw new Error("Format hasil gambar dari API tidak didukung.");

  const body = Buffer.from(response.data);
  const mime = String(response.headers["content-type"] || "").toLowerCase();
  if (mime.startsWith("image/") || hasImageSignature(body)) {
    if (!body.length || body.length > MAX_RESULT_BYTES) {
      throw new Error("Ukuran gambar hasil API tidak valid.");
    }
    return body;
  }

  const payload = decodeJsonOrText(body);
  const imageValue = findImageValue(payload);
  if (!imageValue) {
    throw new Error(getApiError(payload, response.status));
  }

  if (/^https?:\/\//i.test(imageValue)) return downloadResultUrl(imageValue);
  const dataUri = imageValue.match(/^data:image\/[a-z0-9.+-]+;base64,(.+)$/i);
  const base64 = dataUri ? dataUri[1] : imageValue;
  if (!/^[a-z0-9+/=\r\n]+$/i.test(base64) || base64.length < 100) {
    throw new Error("API mengembalikan data gambar yang tidak valid.");
  }
  const buffer = Buffer.from(base64.replace(/\s/g, ""), "base64");
  if (!buffer.length || buffer.length > MAX_RESULT_BYTES) {
    throw new Error("Ukuran gambar hasil API tidak valid.");
  }
  return buffer;
}

async function requestFilter(filter, params) {
  try {
    const response = await axios.get(`${API_BASE}/${filter.route}`, {
      params,
      responseType: "arraybuffer",
      timeout: 120000,
      maxContentLength: MAX_RESULT_BYTES,
      maxBodyLength: MAX_RESULT_BYTES,
      validateStatus: (status) => status >= 200 && status < 300,
    });
    return await extractResultImage(response);
  } catch (error) {
    if (error.response?.data) {
      const payload = decodeJsonOrText(Buffer.from(error.response.data));
      throw new Error(getApiError(payload, error.response.status));
    }
    throw error;
  }
}

function pendingKey(m) {
  return `${m.chat}:${m.sender}`;
}

async function handleTwoImageFilter(m, sock, target, filter, text) {
  const key = pendingKey(m);
  if (/^(batal|cancel|reset)$/i.test(String(text || "").trim())) {
    const removed = pendingSecondImage.delete(key);
    return m.reply(removed ? "✅ Proses dua foto dibatalkan." : "Tidak ada foto yang menunggu.");
  }

  let first = pendingSecondImage.get(key);
  if (first && Date.now() - first.createdAt > PENDING_IMAGE_TTL) {
    pendingSecondImage.delete(key);
    first = null;
  }

  if (!target) {
    return m.reply(
      first
        ? `🖼️ Foto pertama tersimpan. Kirim/reply foto kedua dengan \`${m.prefix}${m.command}\`, atau batalkan dengan \`${m.prefix}${m.command} batal\`.`
        : `Kirim/reply foto pertama dengan \`${m.prefix}${m.command}\`. Setelah itu kirim foto kedua dengan command yang sama.`,
    );
  }

  let current;
  try {
    current = await downloadImage(m, target, sock);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }
  const pending = pendingSecondImage.get(key);
  if (!pending || Date.now() - pending.createdAt > PENDING_IMAGE_TTL) {
    if (pendingSecondImage.size >= 100) {
      const oldest = pendingSecondImage.keys().next().value;
      if (oldest) pendingSecondImage.delete(oldest);
    }
    pendingSecondImage.set(key, { ...current, createdAt: Date.now() });
    return m.reply(
      `✅ Foto pertama tersimpan sementara.\nKirim foto kedua dengan \`${m.prefix}${m.command}\` dalam 10 menit. Untuk batal: \`${m.prefix}${m.command} batal\`.`,
    );
  }

  await m.react("⏳");
  try {
    const [url1, url2] = await Promise.all([
      uploadImage(pending.buffer, pending.mime),
      uploadImage(current.buffer, current.mime),
    ]);
    const result = await requestFilter(filter, { url1, url2 });
    await sock.sendMessage(
      m.chat,
      {
        image: result,
        caption: `✨ *${filter.title}*\nFoto berhasil digabungkan.`,
      },
      { quoted: m },
    );
    pendingSecondImage.delete(key);
    await m.react("✅");
  } catch (error) {
    await m.react("❌");
    return m.reply(`❌ Gagal memproses dua foto: ${error.message}`);
  }
}

async function handler(m, { sock, command, text }) {
  const commandName = String(command || m.command || "").toLowerCase();
  const filter = FILTERS[commandName];
  if (!filter) return;

  const target = getImageTarget(m);
  if (filter.twoImages) {
    return handleTwoImageFilter(m, sock, target, filter, text);
  }

  if (filter.artist && !String(text || "").trim()) {
    return m.reply(`Masukkan nama artis.\nContoh: \`${m.prefix}${commandName} Raisa\` sambil kirim/reply foto.`);
  }

  let image;
  try {
    image = await downloadImage(m, target, sock);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }

  await m.react("⏳");
  try {
    const url = await uploadImage(image.buffer, image.mime);
    const params = { url };
    if (filter.artist) params["nama-artis"] = String(text).trim();
    const result = await requestFilter(filter, params);
    await sock.sendMessage(
      m.chat,
      {
        image: result,
        caption: `✨ *${filter.title}*\nSelesai diproses dengan \`${m.prefix}${commandName}\`.`,
      },
      { quoted: m },
    );
    await m.react("✅");
  } catch (error) {
    console.error(`[IMAGE FILTER:${commandName}]`, error);
    await m.react("❌");
    return m.reply(`❌ Gagal memproses foto: ${error.message}`);
  }
}

export { pluginConfig as config, handler };
