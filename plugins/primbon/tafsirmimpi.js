import axios from "axios"

const pluginConfig = {
  name: "tafsirmimpi",
  alias: ["artimimpi"],
  category: "primbon",
  description: "Cari tafsir mimpi",
  usage: ".tafsirmimpi <kata kunci>",
  example: ".tafsirmimpi bertemu",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

async function handler(m, { args, text, prefix, reply }) {
  const keyword = String(args?.join(" ") || text || "").trim()
  if (!keyword) {
    return reply(`Masukkan kata kunci mimpi.\nContoh: ${prefix || "."}tafsirmimpi bertemu`)
  }
  if (keyword.length > 100) {
    return reply("Kata kunci maksimal 100 karakter.")
  }

  await m.react("⏳")
  try {
    const { data } = await axios.get("https://api.siputzx.my.id/api/primbon/tafsirmimpi", {
      params: { mimpi: keyword },
      timeout: 30_000,
    })
    const result = data?.data
    const entries = Array.isArray(result?.hasil) ? result.hasil.slice(0, 5) : []
    if (!data?.status || !entries.length) {
      await m.react("❌")
      return reply(`Tidak ditemukan tafsir untuk *${keyword}*.`)
    }

    const total = Number(result.total) || entries.length
    let message =
      `🌙 *TAFSIR MIMPI*\n\n` +
      `Kata kunci: *${result.keyword || keyword}*\n` +
      `Hasil ditampilkan: ${entries.length} dari ${total}\n\n`
    for (const [index, entry] of entries.entries()) {
      const dream = String(entry?.mimpi || "Tafsir").slice(0, 120)
      const interpretation = String(entry?.tafsir || "").slice(0, 400)
      message += `*${index + 1}. ${dream}*\n${interpretation}\n\n`
    }
    message += "_Tafsir tradisional untuk hiburan; bukan fakta atau nasihat profesional._"

    await reply(message.trim())
    await m.react("✅")
  } catch (error) {
    console.error("[TAFSIR_MIMPI]", error.message)
    await m.react("❌")
    const status = error.response?.status
    await reply(status
      ? `Layanan tafsir mimpi gagal merespons (HTTP ${status}). Coba lagi nanti.`
      : `Gagal mengambil tafsir mimpi: ${error.message}`)
  }
}

export { pluginConfig as config, handler }
