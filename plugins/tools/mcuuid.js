import axios from "axios"

const pluginConfig = {
  name: "mcuuid",
  alias: ["mcprofile", "mcskin"],
  category: "tools",
  description: "Cari profil Minecraft berdasarkan username",
  usage: ".mcuuid <username>",
  example: ".mcuuid Notch",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
}

const PROFILE_API = "https://api.mojang.com/users/profiles/minecraft/"

async function getMinecraftProfile(username) {
  const response = await axios.get(`${PROFILE_API}${encodeURIComponent(username)}`, {
    timeout: 15_000,
    validateStatus: (status) => status === 200 || status === 404,
  })

  if (response.status === 404 || !response.data?.id) return null

  const uuid = String(response.data.id)
  const trimmedUUID = uuid.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5")
  return {
    username: String(response.data.name || username),
    uuid,
    trimmedUUID,
    avatar: `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/100`,
    body: `https://mc-heads.net/body/${encodeURIComponent(uuid)}/200`,
    skinDownload: `https://mc-heads.net/download/${encodeURIComponent(uuid)}`,
  }
}

async function handler(m, { sock, args, text, prefix, reply }) {
  const username = String(args?.join(" ") || text || "").trim()
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) {
    return reply(`Masukkan username Minecraft yang valid (3–16 huruf, angka, atau _).\nContoh: *${prefix || "."}mcuuid Notch*`)
  }

  await m.react("⏳")
  try {
    const profile = await getMinecraftProfile(username)
    if (!profile) {
      await m.react("❌")
      return reply(`❌ Player *${username}* tidak ditemukan.`)
    }

    const caption =
      `🎮 *MINECRAFT PROFILE*\n\n` +
      `• Username: \`${profile.username}\`\n` +
      `• UUID: \`${profile.uuid}\`\n` +
      `• UUID format: \`${profile.trimmedUUID}\`\n\n` +
      `Avatar: ${profile.avatar}\n` +
      `Unduh skin: ${profile.skinDownload}`

    await sock.sendMessage(m.chat, {
      image: { url: profile.body },
      caption,
    }, { quoted: m })
    await m.react("✅")
  } catch (error) {
    console.error("[MCUUID]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `❌ Mojang API gagal merespons (HTTP ${status}). Coba lagi nanti.`
      : `❌ Gagal mengambil profil Minecraft: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
