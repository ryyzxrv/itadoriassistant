import { ItadoriRuntime } from "../../src/lib/system/bridge.js"
import axios from "axios"

const getAssetBuffer = ItadoriRuntime.getAssetBuffer
const defaultAvatar = ItadoriRuntime.defaultAvatar
const uploadTo0x0 = ItadoriRuntime.uploadTo0x0

const API_URL = "https://apiii-xrina.my.id/canvas/fakeml"
const RANKS = new Set(["epic", "glory", "gm", "honor", "imo", "legend", "mawi"])
const DEFAULT_RANK = "imo"
const DEFAULT_BORDER = 0

const pluginConfig = {
  name: "fakeml",
  alias: ["mlbbfake", "mlcard", "mlfake"],
  category: "maker",
  description: "Buat gambar fake lobby Mobile Legends",
  usage: ".fakeml <username>[|<rank>|<border>] (reply/kirim foto)",
  example: ".fakeml Misaki|glory|3",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

function parseOptions(input) {
  let username
  let rank = DEFAULT_RANK
  let border = DEFAULT_BORDER

  if (input.includes("|")) {
    const parts = input.split("|").map((part) => part.trim())
    if (parts.length > 3) throw new Error("Format: username|rank|border.")
    username = parts[0]
    if (parts[1]) rank = parts[1].toLowerCase()
    if (parts[2]) {
      if (!/^\d+$/.test(parts[2])) throw new Error("Border harus berupa angka 0–16.")
      border = Number(parts[2])
    }
  } else {
    const parts = input.trim().split(/\s+/).filter(Boolean)
    if (/^\d+$/.test(parts[parts.length - 1] || "") && parts.length > 1) {
      border = Number(parts.pop())
    }
    if (RANKS.has((parts[parts.length - 1] || "").toLowerCase()) && parts.length > 1) {
      rank = parts.pop().toLowerCase()
    }
    username = parts.join(" ")
  }

  username = String(username || "").trim()
  if (!username) throw new Error("Username wajib diisi.")
  if (Array.from(username).length > 15) throw new Error("Username maksimal 15 karakter.")
  if (!RANKS.has(rank)) {
    throw new Error(`Rank tidak valid. Pilih: ${[...RANKS].join(", ")}.`)
  }
  if (!Number.isInteger(border) || border < 0 || border > 16) {
    throw new Error("Border harus berupa angka 0–16.")
  }

  return { username, rank, border }
}

function getImageMime(message) {
  const mime = String(
    message?.mimetype ||
    message?.msg?.mimetype ||
    message?.message?.imageMessage?.mimetype ||
    "image/jpeg",
  ).split(";")[0].trim().toLowerCase()
  return mime.startsWith("image/") ? mime : "image/jpeg"
}

async function getAvatarBuffer(m, sock) {
  const quotedImage = m.quoted && (
    m.quoted.type === "imageMessage" ||
    m.quoted.mtype === "imageMessage" ||
    String(m.quoted.mimetype || "").startsWith("image/")
  )

  if (quotedImage && typeof m.quoted.download === "function") {
    return m.quoted.download()
  }

  if (m.isMedia && m.type === "imageMessage" && typeof m.download === "function") {
    return m.download()
  }

  try {
    const profileUrl = await sock.profilePictureUrl(m.sender, "image")
    const response = await axios.get(profileUrl, {
      responseType: "arraybuffer",
      timeout: 15_000,
      maxContentLength: 10 * 1024 * 1024,
    })
    return Buffer.from(response.data)
  } catch {
    return getAssetBuffer("pp-kosong") || defaultAvatar()
  }
}

async function handler(m, { sock, args, text, prefix }) {
  const input = String(text || args?.join(" ") || "").trim()
  let options
  try {
    options = parseOptions(input)
  } catch (error) {
    return m.reply(
      `🎮 *FAKE LOBBY MOBILE LEGENDS*\n\n${error.message}\n\n` +
      `Format: \`${prefix || "."}fakeml <username>|<rank>|<border>\`\n` +
      `Contoh: \`${prefix || "."}fakeml Misaki|glory|3\`\n` +
      `Rank: epic, glory, gm, honor, imo, legend, mawi\n` +
      `Rank/border boleh dikosongkan; default: imo / 0.`
    )
  }

  let avatarBuffer
  try {
    avatarBuffer = await getAvatarBuffer(m, sock)
  } catch (error) {
    console.error("[FAKEML] Avatar download failed:", error.message)
    return m.reply("❌ Gagal mengambil gambar avatar. Coba kirim atau reply foto lain.")
  }
  if (!Buffer.isBuffer(avatarBuffer) || !avatarBuffer.length) {
    return m.reply("❌ Gambar avatar tidak valid. Kirim atau reply sebuah gambar.")
  }

  await m.react("🕒")
  try {
    const uploaded = await uploadTo0x0(avatarBuffer, {
      filename: "fakeml-avatar.jpg",
      contentType: getImageMime(m.quoted || m),
    })
    if (!uploaded?.directUrl) throw new Error("Upload avatar tidak menghasilkan URL gambar.")

    const response = await axios.get(API_URL, {
      params: {
        avatar: uploaded.directUrl,
        username: options.username,
        rank: options.rank,
        border: options.border,
      },
      responseType: "arraybuffer",
      timeout: 45_000,
      maxContentLength: 15 * 1024 * 1024,
    })
    const contentType = String(response.headers["content-type"] || "").toLowerCase()
    if (!contentType.startsWith("image/")) {
      throw new Error(`API mengembalikan format yang bukan gambar${contentType ? ` (${contentType})` : ""}.`)
    }

    await sock.sendMessage(
      m.chat,
      {
        image: Buffer.from(response.data),
        caption: `🎮 *FAKE LOBBY MOBILE LEGENDS*\nUsername: *${options.username}*\nRank: *${options.rank}*\nBorder: *${options.border}*`,
      },
      { quoted: m },
    )
    await m.react("✅")
  } catch (error) {
    console.error("[FAKEML] Generation failed:", error.message)
    await m.react("❌")
    const status = error.response?.status
    await m.reply(status
      ? `❌ API Fake Lobby gagal merespons (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal membuat gambar Fake Lobby: ${error.message || "Terjadi kesalahan tak terduga."}`)
  }
}

export { pluginConfig as config, handler }
