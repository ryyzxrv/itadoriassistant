import axios from "axios"

const pluginConfig = {
  name: "artinama",
  alias: ["namameaning", "artinamaku"],
  category: "primbon",
  description: "Cari arti nama",
  usage: ".artinama <nama>",
  example: ".artinama Putu",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

async function handler(m, { args, text, prefix, reply }) {
  const name = String(args?.join(" ") || text || "").trim()
  if (!name) {
    return reply(`Masukkan nama yang ingin dicari.\nContoh: ${prefix || "."}artinama Putu`)
  }
  if (name.length > 80) {
    return reply("Nama maksimal 80 karakter.")
  }

  await m.react("⏳")
  try {
    const { data } = await axios.get("https://api.siputzx.my.id/api/primbon/artinama", {
      params: { nama: name },
      timeout: 30_000,
    })
    const result = data?.data
    if (!data?.status || !result?.arti) {
      await m.react("❌")
      return reply(`Tidak ditemukan arti nama untuk *${name}*.`)
    }

    const message =
      `📛 *ARTI NAMA*\n\n` +
      `Nama: *${result.nama || name}*\n\n` +
      `${result.arti}` +
      (result.catatan ? `\n\n_${result.catatan}_` : "") +
      `\n\n_Hasil ini bersifat informatif/hiburan._`

    await reply(message)
    await m.react("✅")
  } catch (error) {
    console.error("[ARTI_NAMA]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `Layanan arti nama gagal merespons (HTTP ${status}). Coba lagi nanti.`
      : `Gagal mengambil arti nama: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
