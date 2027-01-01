import {
  createBirthdayCard,
  MAX_PHOTO_BYTES,
  validateBirthdayCardText,
} from "../../src/lib/features/birthday-card.js"

const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

const pluginConfig = {
  name: "birthdaycard",
  alias: ["kartuultah", "templateultah"],
  category: "maker",
  description: "Buat kartu ucapan ulang tahun",
  usage: ".birthdaycard <nama>|<pesan> (opsional reply/kirim foto)",
  example: ".birthdaycard Rayven|Panjang umur dan bahagia selalu!",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

function getImageTarget(m) {
  return [m.quoted, m].find((item) => {
    const mime = String(
      item?.mimetype ||
      item?.msg?.mimetype ||
      item?.message?.imageMessage?.mimetype ||
      "",
    ).split(";")[0].trim().toLowerCase()
    return item?.isImage || item?.type === "imageMessage" ||
      item?.mtype === "imageMessage" || IMAGE_MIME_TYPES.has(mime)
  }) || null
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

async function downloadImage(target, m, sock) {
  if (typeof target.download === "function") return target.download()
  if (target === m && typeof m.download === "function") return m.download()
  if (typeof sock?.downloadMediaMessage === "function") {
    return sock.downloadMediaMessage(target)
  }
  return null
}

async function handler(m, { sock, args, text, prefix, reply }) {
  const raw = String(text || args?.join(" ") || "").trim()
  const parts = raw.split("|")
  if (parts.length > 2) {
    return reply(`Format: \`${prefix || "."}birthdaycard <nama>|<pesan>\``)
  }

  let name
  let message
  try {
    ({ cleanName: name, cleanMessage: message } = validateBirthdayCardText(parts[0], parts[1]))
  } catch (error) {
    return reply(
      `${error.message}\n\n` +
      `Contoh: \`${prefix || "."}birthdaycard Rayven|Panjang umur dan bahagia selalu!\`\n` +
      `Opsional: reply gambar atau kirim gambar bersama command.`
    )
  }

  const target = getImageTarget(m)
  let photoBuffer
  let photoMime = "image/jpeg"
  if (target) {
    const declaredSize = Number(
      target.fileLength ??
      target.msg?.fileLength ??
      target.message?.imageMessage?.fileLength ??
      0,
    )
    if (declaredSize > MAX_PHOTO_BYTES) {
      return reply("Ukuran foto maksimal 15 MB.")
    }
    try {
      photoBuffer = await downloadImage(target, m, sock)
      photoMime = getImageMime(target)
    } catch (error) {
      console.error("[BIRTHDAY_CARD] Photo download failed:", error.message)
      return reply("Gagal mengunduh foto. Kirim ulang atau reply gambar yang valid.")
    }
    if (!Buffer.isBuffer(photoBuffer) || !photoBuffer.length) {
      return reply("Foto tidak valid. Kirim ulang atau reply gambar yang valid.")
    }
    if (photoBuffer.length > MAX_PHOTO_BYTES) {
      return reply("Ukuran foto maksimal 15 MB.")
    }
  }

  await m.react("🎂")
  try {
    const card = await createBirthdayCard({
      name,
      message,
      photoBuffer,
      photoMime,
    })
    await sock.sendMessage(
      m.chat,
      {
        image: card,
        mimetype: "image/png",
        caption: `🎂 Kartu ulang tahun untuk *${name}*`,
      },
      { quoted: m },
    )
    await m.react("✅")
  } catch (error) {
    console.error("[BIRTHDAY_CARD]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `❌ API kartu ulang tahun gagal (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal membuat kartu ulang tahun: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
