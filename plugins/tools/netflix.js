import http from 'http'
import tls from 'tls'
import crypto from 'crypto'
import fs from 'fs'

const pluginConfig = {
    name: 'netflix',
    alias: ['nf', 'nftoken', 'aroshi'],
    category: 'tools',
    description: 'Generate Netflix NF Token (Itadori Edition)',
    usage: '.netflix [plan] [jumlah]',
    example: '.netflix premium 1',
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 2,
    isEnabled: true
}

const BASE = 'https://nftools.aroshi.my.id'
const TARGET_HOST = 'nftools.aroshi.my.id'

const COUNTRY_NAMES = {
  US: 'UNITED STATES', GB: 'UNITED KINGDOM', DE: 'GERMANY', FR: 'FRANCE', JP: 'JAPAN',
  KR: 'SOUTH KOREA', IN: 'INDIA', BR: 'BRAZIL', CA: 'CANADA', AU: 'AUSTRALIA',
  IT: 'ITALY', ES: 'SPAIN', MX: 'MEXICO', PH: 'PHILIPPINES', ID: 'INDONESIA',
  MY: 'MALAYSIA', TH: 'THAILAND', SG: 'SINGAPORE', TR: 'TURKEY', PL: 'POLAND',
  NL: 'NETHERLANDS', SE: 'SWEDEN', NO: 'NORWAY', DK: 'DENMARK', FI: 'FINLAND',
  PT: 'PORTUGAL', AR: 'ARGENTINA', CL: 'CHILE', CO: 'COLOMBIA', PK: 'PAKISTAN',
  BD: 'BANGLADESH', NG: 'NIGERIA', EG: 'EGYPT', ZA: 'SOUTH AFRICA', VN: 'VIETNAM',
  RU: 'RUSSIA', UA: 'UKRAINE',
}

const countryName = code => {
  if (!code || code === 'Unknown' || code === 'NA') return code || 'Unknown'
  return `${code} (${COUNTRY_NAMES[code] || code})`
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

function solvePowNative(challenge) {
  for (let n = 0; n < 2000000; n++) {
    const hash = crypto.createHash('sha256').update(challenge + n).digest('hex')
    if (hash.startsWith('0000')) {
      return challenge + ':' + n
    }
  }
  return null
}

async function generateDirect(plan) {
  try {
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
      'Referer': `${BASE}/nftoken`
    }

    const sRes = await fetch(`${BASE}/api/session`, { method: 'POST', headers })
    const sData = await sRes.json()
    if (!sData.success || !sData.token) {
      return { success: false, error: sData.error || 'session_failed' }
    }

    const token = sData.token
    headers['X-NFToken-Session'] = token

    const r1 = await fetch(`${BASE}/api/random`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ plan })
    })
    const d1 = await r1.json()

    let finalData = d1

    if (d1.powChallenge) {
      const proof = solvePowNative(d1.powChallenge)
      if (!proof) return { success: false, error: 'pow_failed' }

      headers['X-PoW-Proof'] = proof
      const r2 = await fetch(`${BASE}/api/random`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ plan })
      })
      finalData = await r2.json()
    }

    if (finalData.success && finalData.url) {
      return {
        success: true,
        plan: finalData.plan || plan,
        quality: finalData.quality || '—',
        country: finalData.country || 'Unknown',
        url: finalData.url,
        expires: finalData.expires || null,
        pool: finalData.pool || null,
      }
    }

    return { success: false, error: finalData.error || 'unknown_error' }
  } catch (e) {
    return { success: false, error: e.message }
  }
}

async function handler(m, { sock, args }) {
    try {
        await m.reply('🌸 *[Itadori]* ⏳ Mengambil token Netflix premium, mohon bersabar...')

        const cleanArgs = args.filter(a => !a.startsWith('--'))
        const planArg = cleanArgs.find(a => ['premium', 'standard', 'basic'].includes(a.toLowerCase())) || 'premium'
        const countArg = cleanArgs.find(a => !isNaN(a)) || 1
        const count = Math.min(parseInt(countArg), 5)

        const results = []
        let attempt = 0
        const MAX_RETRIES = count * 3

        while (results.length < count && attempt < MAX_RETRIES) {
            attempt++
            const result = await generateDirect(planArg)

            if (result.success) {
                results.push(result)
            }

            if (results.length < count) await sleep(1000)
        }

        if (results.length === 0) {
            return await m.reply('❌ *Gagal mendapatkan link NFToken.* Koneksi ditolak atau batas rate limit tercapai.')
        }

        let caption = `⛩️ ── *NETFLIX TOKEN GENERATOR* ── ⛩️\n\n`
        caption += `🌸 *Plan:* ${planArg.toUpperCase()}\n`
        caption += `🍡 *Berhasil:* ${results.length}/${count} token\n`
        caption += `🇯🇵 *Tema:* JapaNesia Edition\n\n`

        results.forEach((r, i) => {
            caption += `🎌 *[ Link Sesi #${i + 1} ]*\n`
            caption += `🌐 *Negara:* ${countryName(r.country)}\n`
            caption += `⭐ *Kualitas:* ${r.quality}\n`
            caption += `⏳ *Kadaluarsa:* ${r.expires || '—'}\n`
            if (r.pool) caption += `📦 *Stok Pool:* ${r.pool.available} tersedia\n`
            caption += `🔗 *URL Akses:* ${r.url}\n\n`
        })

        caption += `──────────────────────────────\n`
        caption += `✨ *Watermark:* Itadori\n`
        caption += `💻 *Developer:* SkyZynssX`

        try {
            fs.writeFileSync('results-aroshi.json', JSON.stringify(results, null, 2))
        } catch (err) {}

        await sock.sendMessage(m.chat, { text: caption.trim() }, { quoted: m })
    } catch (error) {
        console.error('Netflix Plugin Error:', error)
        await m.reply('❌ *GAGAL*\n\n> ' + error.message)
    }
}

export { pluginConfig as config, handler }