/*
╔══════════════════════════════════════════════╗
║     👑  𝑨𝑵𝑵𝑨 𝒀𝑨𝑴𝑨𝑫𝑨 𝑴𝑫 〽️                    ║
╚══════════════════════════════════════════════╝

🪽 𝑵𝒐𝒕𝒆 :
Itadori adalah skrip downloader & tools serbaguna.

╭───────────「 🜲 𝑰𝑵𝑭𝑶 𝑨𝑵𝑵𝑨 𝒀𝑨𝑴𝑨𝑫𝑨 」───────────╮
│ 👤 Developer : SkyZynssX
│ 🎵 TikTok    : https://tiktok.com/@Itadori-md1
╰─────────────────────────────────────────────╯

        ⚠️ 𝑫𝑶 𝑵𝑶𝑻 𝑹𝑬𝑴𝑶𝑽𝑬 𝑪𝑹𝑬𝑫𝑰𝑻 ⚠️
              ❖ 𝐉𝐚𝐧𝐠𝐚𝐧 𝐡𝐚𝐩𝐮𝐬 𝐜𝐫𝐞𝐝𝐢𝐭 ❖

                 「 👑 𝑨𝑵𝑵𝑨 𝒀𝑨𝑴𝑨𝑫𝑨 𝑴👑 」
*/

import fs from 'fs'
import path from 'path'
import FormData from 'form-data'
import axios from 'axios'

// ── Method 1: Pixelcut API ──────────────────────────────────────────
async function removeBgPixelcut(imgPath) {
  const form = new FormData()
  form.append('image', fs.createReadStream(imgPath))
  form.append('format', 'png')
  form.append('model', 'v1')

  const res = await axios.post('https://api2.pixelcut.app/image/matte/v1', form, {
    headers: {
      ...form.getHeaders(),
      'User-Agent'         : 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
      'Accept'             : 'application/json, text/plain, */*',
      'x-locale'           : 'en',
      'x-client-version'   : 'web:pixa.com:4a5b0af2',
      'origin'             : 'https://www.pixa.com',
      'referer'            : 'https://www.pixa.com/',
      'accept-language'    : 'id-ID,id;q=0.9,en-AU;q=0.8,en;q=0.7',
    },
    responseType: 'arraybuffer',
    timeout: 30000,
    maxBodyLength: Infinity,
  })

  if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(res.data)
}

// ── Method 2: removebg.one API ────────────────────────────────────────────────
async function removeBgOne(imgPath) {
  const buf = fs.readFileSync(imgPath)
  const form = new FormData()
  form.append('file', buf, { filename: 'image.jpg', contentType: 'image/jpeg' })

  const { data } = await axios.post('https://removebg.one/api/predict/v2', form, {
    headers: {
      ...form.getHeaders(),
      'user-agent' : 'Mozilla/5.0 (Linux; Android 10)',
      accept       : 'application/json, text/plain, */*',
      platform     : 'PC',
      origin       : 'https://removebg.one',
      referer      : 'https://removebg.one/upload',
    },
    maxBodyLength: Infinity,
    timeout: 30000,
  })

  const cutoutUrl = data?.data?.cutoutUrl
  if (!cutoutUrl) throw new Error('No cutout URL in response')

  const imgRes = await axios.get(cutoutUrl, { responseType: 'arraybuffer', timeout: 30000 })
  return Buffer.from(imgRes.data)
}

// ── Main function: try method 1 → method 2 ───────────────────────────────────
async function removeBg(imgPath) {
  try {
    const buf = await removeBgPixelcut(imgPath)
    if (buf && buf.length > 1000) return buf
    throw new Error('Result too small')
  } catch (e1) {
    console.log('[removebg] Method 1 gagal:', e1.message, '→ coba Method 2')
    const buf = await removeBgOne(imgPath)
    if (buf && buf.length > 1000) return buf
    throw new Error('Semua metode gagal')
  }
}

const pluginConfig = {
    name: 'removebg2',
    alias: ['rbg', 'hapusbg', 'rmbg'],
    category: 'tools',
    description: 'Hapus background gambar secara otomatis menggunakan AI',
    usage: '.removebg (kirim/reply gambar)',
    example: '.removebg',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 2,
    isEnabled: true
}

async function handler(m, { sock, prefix, command }) {
    const conn = sock
    const jid = m.chat
    const reply = t => (typeof m.reply === 'function' ? m.reply(t) : conn.sendMessage(jid, { text: t }, { quoted: m }))
    const react = e => (typeof m.react === 'function' ? m.react(e).catch(() => { }) : Promise.resolve())

    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || q.mediaType || ''
    const hasImage = /image/.test(mime)

    if (!hasImage) {
        return reply(`📸 Kirim atau balas gambar dengan perintah *${prefix + command}*`)
    }

    await react('⏳')
    let imgPath = null

    try {
        if (typeof q.download === 'function') {
            const buf = await q.download()
            if (buf) {
                imgPath = path.join('./tmp', `rbg_${Date.now()}.jpg`)
                fs.mkdirSync('./tmp', { recursive: true })
                fs.writeFileSync(imgPath, buf)
            }
        }

        if (!imgPath && typeof conn.downloadAndSaveMediaMessage === 'function') {
            imgPath = await conn.downloadAndSaveMediaMessage(q).catch(() => null)
        }

        if (!imgPath) {
            throw new Error('Gagal mengunduh gambar. Pastikan media valid.')
        }

        reply('⏳ *Menghapus background...*\n_Harap tunggu sekitar 10–20 detik..._')

        const resultBuf = await removeBg(imgPath)

        await conn.sendMessage(
            jid,
            {
                image: resultBuf,
                caption: `✅ *REMOVEBG SUCCESS*\n\n🖼️ Background berhasil dihapus!`
            },
            { quoted: m }
        )

        await react('✅')

    } catch (error) {
        console.error('[removebg ERROR]:', error)
        await react('❌').catch(() => {})
        
        let errMsg = error.message || 'Unknown error'
        if (errMsg.includes('ECONNREFUSED') || errMsg.includes('timeout')) {
            errMsg = 'Server sedang tidak bisa diakses, coba lagi nanti'
        } else if (errMsg.includes('HTTP 4') || errMsg.includes('too small')) {
            errMsg = 'Gagal memproses gambar — coba gunakan gambar lain'
        }

        await reply(`❌ *Gagal hapus background!*\n\n_${errMsg}_`)
    } finally {
        try {
            if (imgPath && fs.existsSync(imgPath)) {
                fs.unlinkSync(imgPath)
            }
        } catch (_) {}
    }
}

export { pluginConfig as config, handler }