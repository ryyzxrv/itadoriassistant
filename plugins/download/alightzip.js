import axios from "axios"

const API_URL = "https://apiii-xrina.my.id/download/am-dl"
const MAX_ZIP_BYTES = 100 * 1024 * 1024
const ALIGHT_HOSTS = new Set([
  "alight.link",
  "www.alight.link",
  "alightcreative.com",
  "www.alightcreative.com",
])

const pluginConfig = {
  name: "alightzip",
  alias: ["amzip", "amproject", "amprojectdl", "alightmotiondl"],
  category: "download",
  description: "Download project atau preset Alight Motion sebagai ZIP",
  usage: ".alightzip <link project/preset>",
  example: ".alightzip https://alight.link/xxxx",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

function validateAlightUrl(input) {
  if (!input || input.length > 2048) {
    throw new Error("Masukkan tautan project/preset Alight Motion yang valid.")
  }

  let url
  try {
    url = new URL(input)
  } catch {
    throw new Error("Format link tidak valid. Sertakan https:// di depan link.")
  }

  if (url.protocol !== "https:") {
    throw new Error("Link harus menggunakan HTTPS.")
  }
  if (url.username || url.password || !ALIGHT_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Gunakan link dari alight.link atau alightcreative.com.")
  }
  return url.toString()
}

function getZipFilename(headers) {
  const disposition = String(headers["content-disposition"] || "")
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  const regularName = disposition.match(/filename="?([^";]+)"?/i)?.[1]
  let name = regularName || `alight-project-${Date.now()}.zip`
  if (encodedName) {
    try {
      name = decodeURIComponent(encodedName)
    } catch {
      name = regularName || `alight-project-${Date.now()}.zip`
    }
  }
  name = name.replace(/[\\/:*?"<>|\r\n]/g, "_").trim()
  if (!name) name = `alight-project-${Date.now()}.zip`
  if (!/\.zip$/i.test(name)) name += ".zip"
  return name.slice(0, 120)
}

function readApiError(buffer) {
  try {
    const body = JSON.parse(buffer.toString("utf8"))
    return body.message || body.error || body.msg || ""
  } catch {
    return ""
  }
}

async function handler(m, { sock, args, text, reply }) {
  const rawUrl = String(args?.[0] || text || m.quoted?.text || "").trim()
  let projectUrl
  try {
    projectUrl = validateAlightUrl(rawUrl)
  } catch (error) {
    return reply(
      `❌ ${error.message}\n\n` +
      `Contoh: \`${m.prefix || "."}alightzip https://alight.link/xxxx\``
    )
  }

  await m.react("⏳")
  try {
    const response = await axios.get(API_URL, {
      params: { url: projectUrl },
      responseType: "arraybuffer",
      timeout: 90_000,
      maxContentLength: MAX_ZIP_BYTES,
      maxBodyLength: MAX_ZIP_BYTES,
    })
    const zip = Buffer.from(response.data)
    const isZip = zip.length >= 4 &&
      zip[0] === 0x50 && zip[1] === 0x4b &&
      ((zip[2] === 0x03 && zip[3] === 0x04) ||
       (zip[2] === 0x05 && zip[3] === 0x06) ||
       (zip[2] === 0x07 && zip[3] === 0x08))
    if (!isZip) {
      const detail = readApiError(zip)
      throw new Error(detail || "API tidak mengembalikan file ZIP yang valid.")
    }

    await sock.sendMessage(
      m.chat,
      {
        document: zip,
        mimetype: "application/zip",
        fileName: getZipFilename(response.headers),
        caption: "✅ Project/preset Alight Motion berhasil diunduh.",
      },
      { quoted: m },
    )
    await m.react("✅")
  } catch (error) {
    console.error("[ALIGHT_ZIP]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `❌ API Alight Motion gagal merespons (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal mengunduh project Alight Motion: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
