/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'
import FormData from 'form-data'

const config = ItadoriRuntime.config;
const uploadToCatboxFile = ItadoriRuntime.uploadToCatboxFile;
const sendImageAsSticker = ItadoriRuntime.sendImageAsSticker;
const pickImage = ItadoriRuntime.pickImage;
const uploadFile = ItadoriRuntime.uploadFile;
const reactTo = ItadoriRuntime.reactTo;

const pluginConfig = {
    name: "smeme",
    alias: ["stikermeme"],
    category: "sticker",
    description: "smeme atas|bawah",
    usage: ".smeme atas|bawah",
    example: ".smeme atas|bawah",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

  async function uploadUguu(buffer, ext) {
    const form = new FormData()
    form.append('files[]', buffer, { filename: `meme.${ext}` })
    const res = await axios.post('https://uguu.se/upload.php', form, { headers: form.getHeaders(), timeout: 30000 })
    return res.data?.files?.[0]?.url
  }

  async function isDirectImage(url) {
    try {
      const r = await axios.get(url, { responseType: 'stream', timeout: 15000, validateStatus: () => true })
      r.data.destroy()
      return r.status === 200 && /^image\//i.test(String(r.headers['content-type'] || ''))
    } catch {
      return false
    }
  }

  function getMemeUploaders(buffer, mime) {
    const ext = /png/.test(mime) ? 'png' : 'jpg'
    return [
      () => uploadToCatboxFile(buffer, `meme.${ext}`),
      () => uploadUguu(buffer, ext),
      () => uploadFile(buffer)
    ]
  }


  const formatMemegenText = (str) => {
    if (!str || !str.trim()) return '_'
    return str.trim()
      .replace(/_/g, '__')
      .replace(/-/g, '--')
      .replace(/ /g, '_')
      .replace(/\?/g, '~q')
      .replace(/%/g, '~p')
      .replace(/#/g, '~h')
      .replace(/\//g, '~s')
      .replace(/\\/g, '~b')
      .replace(/"/g, "''")
      .replace(/&/g, '~a')
  }

  async function handler(m, { sock, text, reply, prefix, usedPrefix, command }) {
    const p = usedPrefix ?? prefix ?? '.'
    const image = pickImage(m)

    if (!image) {
      return reply(`Kirim/Balas gambar dengan teks:\n${p}${command || 'smeme'} teks atas|teks bawah\n\n❌ Hanya bisa digunakan untuk Gambar (Bukan Stiker)!`)
    }

    const [atas, bawah] = text ? String(text).split('|') : ['', '']

    await reactTo(sock, m, '⏳')
    await reply(global.mess?.wait || 'Tunggu sebentar ya...')

    try {
      const mediaBuffer = await image.download()
      if (!mediaBuffer?.length) throw new Error('Gagal mengunduh gambar, coba kirim ulang.')

      const encodedAtas = encodeURIComponent(formatMemegenText(atas))
      const encodedBawah = encodeURIComponent(formatMemegenText(bawah))
      let response = null
      let renderError = null
      for (const upload of getMemeUploaders(mediaBuffer, image.mime || '')) {
        let imageUrl
        try {
          imageUrl = await upload()
        } catch {
          continue
        }
        if (!imageUrl || !(await isDirectImage(imageUrl))) continue

        const apiUrl = `https://api.memegen.link/images/custom/${encodedAtas}/${encodedBawah}.png?background=${encodeURIComponent(imageUrl)}`
        try {
          response = await axios.get(apiUrl, {
            responseType: 'arraybuffer',
            timeout: 60000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
          })
          break
        } catch (error) {
          if (error.response?.status !== 415) throw error
          renderError = error
        }
      }
      if (!response) {
        if (renderError) {
          throw new Error('Layanan meme tidak dapat mengakses gambar dari server hosting. Coba lagi nanti.')
        }
        throw new Error('Gagal mengunggah gambar atau membuat meme. Coba lagi nanti.')
      }

      const resultBuffer = Buffer.from(response.data)

      await sendImageAsSticker(sock, m.chat, resultBuffer, m, {
        packname: config.sticker.packname,
        author: config.sticker.author
      })

      await reactTo(sock, m, '✅')
    } catch (error) {
      console.error('[SMEME ERROR]', error?.message || error)
      await reactTo(sock, m, '❌')
      return reply(`❌ ${error?.message || global.mess?.error || 'Terjadi kesalahan.'}`)
    }
  }

export { pluginConfig as config, handler }
