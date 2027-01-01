import axios from "axios"

const pluginConfig = {
  name: "imgtoprompt",
  alias: ["img2prompt", "imagetoprompt", "i2p"],
  category: "ai",
  description: "Ubah gambar menjadi prompt AI; gambar diproses oleh imageprompt.org",
  usage: ".imgtoprompt setuju (reply gambar)",
  example: ".imgtoprompt setuju",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

function getTarget(m) {
  const candidates = [m.quoted, m]
  return candidates.find((item) => {
    const mime = String(item?.mimetype || item?.msg?.mimetype || item?.message?.imageMessage?.mimetype || "")
      .split(";")[0]
      .trim()
      .toLowerCase()
    return MIME_TYPES.has(mime)
  }) || null
}

async function downloadImage(target, m, sock) {
  if (typeof target.download === "function") return target.download()
  if (target === m && typeof m.download === "function") return m.download()
  if (typeof sock?.downloadMediaMessage === "function") return sock.downloadMediaMessage(target)
  return null
}

async function handler(m, { sock, text, reply }) {
  const target = getTarget(m)
  if (!target) {
    return reply("📸 Kirim atau reply gambar JPG, PNG, atau WebP.\n\nContoh: reply gambar dengan `.imgtoprompt setuju`.")
  }

  if (String(text || "").trim().toLowerCase() !== "setuju") {
    return reply(
      "🔒 Untuk membuat prompt, gambar akan dikirim ke layanan pihak ketiga imageprompt.org.\n" +
      "Jika Anda setuju, kirim ulang perintah dengan tambahan `setuju`, misalnya `.imgtoprompt setuju`."
    )
  }

  const mime = String(target.mimetype || target.msg?.mimetype || target.message?.imageMessage?.mimetype || "")
    .split(";")[0]
    .trim()
    .toLowerCase()
  const fileLength = Number(target.fileLength ?? target.msg?.fileLength ?? 0)
  if (Number.isFinite(fileLength) && fileLength > MAX_IMAGE_BYTES) {
    return reply("❌ Ukuran gambar maksimal 10 MB.")
  }

  await m.react("⏳")
  try {
    const buffer = await downloadImage(target, m, sock)
    if (!Buffer.isBuffer(buffer) || !buffer.length) {
      throw new Error("Gagal mengunduh gambar. Kirim ulang atau reply gambar yang valid.")
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new Error("Ukuran gambar maksimal 10 MB.")
    }

    const response = await axios.post(
      "https://imageprompt.org/api/ai/prompts/image",
      {
        base64Url: `data:${mime};base64,${buffer.toString("base64")}`,
        imageModelId: 0,
        language: "en",
      },
      {
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Content-Type": "application/json",
          origin: "https://imageprompt.org",
          referer: "https://imageprompt.org/image-to-prompt",
        },
        timeout: 60_000,
        maxBodyLength: MAX_IMAGE_BYTES * 1.5,
      }
    )

    const prompt = String(response.data?.prompt || "").trim()
    if (!prompt) throw new Error("Layanan tidak menghasilkan prompt untuk gambar ini.")

    const safePrompt = prompt.replace(/```/g, "'''")
    await reply(`🎨 *IMAGE TO PROMPT*\n\n\`\`\`\n${safePrompt}\n\`\`\``)
    await m.react("✅")
  } catch (error) {
    console.error("[IMG_TO_PROMPT]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `❌ Layanan imageprompt.org gagal (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal membuat prompt: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
