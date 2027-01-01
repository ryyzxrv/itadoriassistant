/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const sfileSearch = ItadoriRuntime.sfileSearch;
const sfileDownload = ItadoriRuntime.sfileDownload;

const pluginConfig = {
    name: "sfile",
    alias: ["sfiledl"],
    category: "download",
    description: "sfile",
    usage: ".sfile",
    example: ".sfile",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}


  async function handler(m, { conn, text, command }) {
    if (!text) throw 'Masukkan query atau link!'

    // .sfile dengan link sfile.co langsung didownload, bukan dicari (dulu ini
    // selalu dianggap pencarian walau inputnya link, jadi selalu gagal/error).
    const isLink = text.includes('sfile.co')

    if (command === 'sfiledl' || (command === 'sfile' && isLink)) {
      if (!isLink) throw 'Link tidak valid'

      const { metadata, download } = await sfileDownload(text, true)

      const caption = `📄 Nama: ${metadata.filename}
📦 Tipe: ${metadata.mimetype}
⬇️ Download: ${metadata.download_count}
👤 Author: ${metadata.author_name}`

      await conn.sendFile(m.chat, download, { filename: metadata.filename, caption, quoted: m })
      return
    }

    if (command === 'sfile') {
      const results = await sfileSearch(text)

      if (!results.length) throw 'File tidak ditemukan'

      let msg = '🔎 Hasil pencarian:\n\n'

      results.slice(0, 10).forEach((v, i) => {
        msg += `${i + 1}. ${v.title}\n`
        msg += `📦 ${v.size}\n`
        msg += `🔗 ${v.link}\n\n`
      })

      m.reply(msg)
    }
  }

export { pluginConfig as config, handler }
