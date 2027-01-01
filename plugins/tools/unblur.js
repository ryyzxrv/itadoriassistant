import axios from 'axios'

const pluginConfig = {
    name: 'unblur',
    alias: ['hd', 'enhance'],
    category: 'tools',
    description: 'Pertajam dan unblur gambar',
    usage: '.unblur <url|reply gambar> [2K|4K] [0|1]',
    example: '.unblur https://example.com/foto.jpg 2K 0',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true
}

function extractImageUrlFromJson(payload) {
    const root = payload?.data || payload?.result || payload || {}
    const candidate =
        root.url ||
        root.image ||
        root.result_url ||
        root.output ||
        (typeof root.data === 'string' ? root.data : '') ||
        (typeof payload?.result === 'string' ? payload.result : '')
    return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : ''
}

async function uploadTempImage(buffer, mime = 'image/jpeg') {
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg'

    // 1. Primary: Catbox.moe
    try {
        const form = new FormData()
        form.append('reqtype', 'fileupload')
        form.append('fileToUpload', new Blob([buffer], { type: mime }), `image.${ext}`)

        const res = await fetch('https://catbox.moe/user/api.php', {
            method: 'POST',
            body: form
        })
        const url = (await res.text()).trim()
        if (res.ok && /^https?:\/\//i.test(url)) return url
    } catch {}

    // 2. Fallback: Uguu.se
    try {
        const form = new FormData()
        form.append('files[]', new Blob([buffer], { type: mime }), `image.${ext}`)

        const res = await fetch('https://uguu.se/upload', {
            method: 'POST',
            body: form
        })
        const json = await res.json()
        const url = json?.files?.[0]?.url || ''
        if (/^https?:\/\//i.test(url)) return url.trim()
    } catch {}

    throw new Error('Gagal mengunggah gambar ke server sementara')
}

async function resolveTargetImage(m, rawArgs) {
    const clean = String(rawArgs || '').trim()
    const pipeParts = clean.split('|').map(s => s.trim())
    const spaceParts = clean.split(/\s+/).filter(Boolean)

    let url = ''
    let resolution = '2K'
    let detail = '0'

    if (pipeParts.length > 1 || /^https?:\/\//i.test(pipeParts[0] || '')) {
        url = pipeParts[0] || ''
        if (pipeParts[1]) resolution = pipeParts[1].toUpperCase()
        if (pipeParts[2] !== undefined) detail = String(pipeParts[2]).trim()
    } else if (/^https?:\/\//i.test(spaceParts[0] || '')) {
        url = spaceParts[0]
        if (spaceParts[1]) resolution = spaceParts[1].toUpperCase()
        if (spaceParts[2] !== undefined) detail = String(spaceParts[2]).trim()
    } else {
        if (spaceParts[0]) resolution = spaceParts[0].toUpperCase()
        if (spaceParts[1] !== undefined) detail = String(spaceParts[1]).trim()
    }

    if (!['2K', '4K'].includes(resolution)) resolution = '2K'
    if (!['0', '1'].includes(detail)) detail = '0'

    if (url) return { url, resolution, detail }

    const quoted = m.quoted ? m.quoted : m
    const mime = quoted?.mimetype || quoted?.msg?.mimetype || ''
    if (/image\//i.test(mime) && typeof quoted?.download === 'function') {
        const buf = await quoted.download()
        if (Buffer.isBuffer(buf) && buf.length > 0) {
            return { buffer: buf, mime, resolution, detail }
        }
    }

    return { url: '', resolution, detail }
}

async function handler(m, { sock, text }) {
    try {
        const rawText = typeof text === 'string' ? text : (m.text || '').replace(/^\S+\s*/, '')
        const target = await resolveTargetImage(m, rawText)

        if (!target.url && !target.buffer) {
            return await m.reply(
                '⚠️ *FORMAT SALAH*\n\n' +
                `Kirim/reply gambar atau masukkan URL:\n> ${pluginConfig.example}`
            )
        }

        await m.reply('⏳ *Sedang memproses unblur gambar...*')

        const sourceUrl = target.url || (await uploadTempImage(target.buffer, target.mime))
        const apiUrl = `https://api-cloud.my.id/tools/unblur?url=${encodeURIComponent(sourceUrl)}&resolution=${encodeURIComponent(target.resolution)}&type=url&detail=${encodeURIComponent(target.detail)}`

        const res = await axios.get(apiUrl, {
            responseType: 'arraybuffer',
            timeout: 50000,
            headers: {
                'User-Agent': 'Mozilla/5.0'
            },
            validateStatus: () => true
        })

        if (res.status < 200 || res.status >= 300) {
            let detailMsg = `HTTP ${res.status}`
            try {
                const errJson = JSON.parse(Buffer.from(res.data).toString('utf8'))
                detailMsg = errJson.message || errJson.error || JSON.stringify(errJson)
            } catch {
                const rawErr = Buffer.from(res.data).toString('utf8').trim()
                if (rawErr) detailMsg = rawErr.slice(0, 150)
            }
            throw new Error(`API (${res.status}): ${detailMsg}`)
        }

        const contentType = String(res.headers['content-type'] || '').toLowerCase()
        let outBuffer = null

        if (contentType.startsWith('image/')) {
            outBuffer = Buffer.from(res.data)
        } else {
            const jsonData = JSON.parse(Buffer.from(res.data).toString('utf8'))
            const resultUrl = extractImageUrlFromJson(jsonData)
            if (!resultUrl) throw new Error('URL hasil unblur tidak ditemukan pada respons API')
            const imgRes = await axios.get(resultUrl, { responseType: 'arraybuffer', timeout: 50000 })
            outBuffer = Buffer.from(imgRes.data)
        }

        await sock.sendMessage(
            m.chat,
            {
                image: outBuffer,
                caption: `✅ *UNBLUR BERHASIL*\n\n• *Resolution:* ${target.resolution}\n• *Detail:* ${target.detail}`
            },
            { quoted: m }
        )
    } catch (error) {
        console.error('Unblur Plugin Error:', error)
        await m.reply('❌ *GAGAL*\n\n> ' + error.message)
    }
}

export { pluginConfig as config, handler }