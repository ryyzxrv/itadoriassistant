import axios from "axios"
import { uploadTempBuffer } from "../convert/tourl.js"

const API_URL = "https://apiii-xrina.my.id/canvas/template-qris"
const MAX_IMAGE_BYTES = 15 * 1024 * 1024
const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

const pluginConfig = {
  name: "templateqris",
  alias: ["qristemplate", "qrisframe"],
  category: "maker",
  description: "Pasang gambar QRIS ke template frame",
  usage: ".templateqris [1-3] (kirim/reply gambar QRIS)",
  example: ".templateqris 2",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

function getImageTarget(m) {
  const candidates = [m.quoted, m]
  return candidates.find((message) => {
    const mime = String(
      message?.mimetype ||
      message?.msg?.mimetype ||
      message?.message?.imageMessage?.mimetype ||
      "",
    ).split(";")[0].trim().toLowerCase()
    return message?.isImage || message?.type === "imageMessage" ||
      message?.mtype === "imageMessage" || IMAGE_MIME_TYPES.has(mime)
  }) || null
}

async function downloadImage(target, m, sock) {
  if (typeof target.download === "function") return target.download()
  if (target === m && typeof m.download === "function") return m.download()
  if (typeof sock?.downloadMediaMessage === "function") {
    return sock.downloadMediaMessage(target)
  }
  return null
}

function getImageMime(target) {
  const mime = String(
    target?.mimetype ||
    target?.msg?.mimetype ||
    target?.message?.imageMessage?.mimetype ||
    "",
  ).split(";")[0].trim().toLowerCase()
  return IMAGE_MIME_TYPES.has(mime) ? mime : "image/jpeg"
}

async function handler(m, { sock, args, text, prefix, reply }) {
  const rawTemplate = String(args?.[0] || text || "").trim()
  const template = rawTemplate ? Number(rawTemplate) : 1
  if (!Number.isInteger(template) || template < 1 || template > 3) {
    return reply(`Nomor template harus 1–3.\nContoh: ${prefix || "."}templateqris 2`)
  }

  const target = getImageTarget(m)
  if (!target) {
    return reply(
      `Kirim gambar QRIS dengan caption \`${prefix || "."}templateqris [1-3]\`, ` +
      `atau reply gambar QRIS dengan command tersebut.`
    )
  }

  const declaredSize = Number(
    target.fileLength ??
    target.msg?.fileLength ??
    target.message?.imageMessage?.fileLength ??
    0,
  )
  if (declaredSize > MAX_IMAGE_BYTES) {
    return reply("Ukuran gambar QRIS maksimal 15 MB.")
  }

  await m.react("⏳")
  try {
    const imageBuffer = await downloadImage(target, m, sock)
    if (!Buffer.isBuffer(imageBuffer) || !imageBuffer.length) {
      throw new Error("Gagal mengunduh gambar. Kirim ulang atau reply gambar QRIS.")
    }
    if (imageBuffer.length > MAX_IMAGE_BYTES) {
      throw new Error("Ukuran gambar QRIS maksimal 15 MB.")
    }

    const imageUrl = await uploadTempBuffer(
      imageBuffer,
      "qris-image",
      getImageMime(target),
    )
    if (!imageUrl) {
      throw new Error("Upload gambar QRIS tidak menghasilkan tautan langsung.")
    }

    const response = await axios.get(API_URL, {
      params: { url: imageUrl, template },
      responseType: "arraybuffer",
      timeout: 45_000,
      maxContentLength: 20 * 1024 * 1024,
    })
    const contentType = String(response.headers["content-type"] || "").toLowerCase()
    if (!contentType.startsWith("image/")) {
      throw new Error(
        `API tidak mengembalikan gambar${contentType ? ` (${contentType})` : ""}.`,
      )
    }

    await sock.sendMessage(
      m.chat,
      {
        image: Buffer.from(response.data),
        mimetype: "image/png",
        caption: `✅ QRIS berhasil dipasang ke template ${template}.`,
      },
      { quoted: m },
    )
    await m.react("✅")
  } catch (error) {
    console.error("[TEMPLATE_QRIS]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `❌ API template QRIS gagal (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal membuat template QRIS: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
