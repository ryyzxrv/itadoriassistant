import axios from 'axios'

const pluginConfig = {
    name: 'toblur',
    alias: ['toblur-blur'],
    category: 'tools',
    description: 'Beri efek blur pada gambar',
    usage: '.toblur <url|reply gambar> [type] [radius]',
    example: '.toblur https://example.com/foto.jpg gaussian 15',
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

async function resolveTargetImageUrl(m, rawArgs) {
    const clean = String(rawArgs || '').trim()
    const pipeParts = clean.split('|').map(s => s.trim())
    const spaceParts = clean.split(/\s+/).filter(Boolean)

    let url = ''
    let type = 'gaussian'
    let radius = 10

    if (pipeParts.length > 1 || /^https?:\/\//i.test(pipeParts[0] || '')) {
        url = pipeParts[0] || ''
        if (pipeParts[1]) type = pipeParts[1].toLowerCase()
        if (pipeParts[2] && !Number.isNaN(Number(pipeParts[2]))) radius = Number(pipeParts[2])
    } else if (/^https?:\/\//i.test(spaceParts[0] || '')) {
        url = spaceParts[0]
        if (spaceParts[1]) type = spaceParts[1].toLowerCase()
        if (spaceParts[2] && !Number.isNaN(Number(spaceParts[2]))) radius = Number(spaceParts[2])
    } else {
        if (spaceParts[0]) type = spaceParts[0].toLowerCase()
        if (spaceParts[1] && !Number.isNaN(Number(spaceParts[1]))) radius = Number(spaceParts[1])
    }

    if (!['gaussian', 'box'].includes(type)) type = 'gaussian'
    radius = Math.min(100, Math.max(1, Number.isFinite(radius) ? radius : 10))

    if (url) return { url, type, radius }

    const quoted = m.quoted ? m.quoted : m
    const mime = quoted?.mimetype || quoted?.msg?.mimetype || ''
    if (/image\//i.test(mime) && typeof quoted?.download === 'function') {
        const buf = await quoted.download()
        if (Buffer.isBuffer(buf) && buf.length > 0) {
            return { buffer: buf, type, radius }
        }
    }

    return { url: '', type, radius }
}

async function handler(m, { sock, text }) {
    try {
        const rawText = typeof text === 'string' ? text : (m.text || '').replace(/^\S+\s*/, '')
        const target = await resolveTargetImageUrl(m, rawText)

        if (!target.url && !target.buffer) {
            return await m.reply(
                '⚠️ *FORMAT SALAH*\n\n' +
                `Kirim/reply gambar atau masukkan URL:\n> ${pluginConfig.example}`
            )
        }

        await m.reply('⏳ *Sedang memproses efek blur...*')

        let sourceUrl = target.url
        if (!sourceUrl && target.buffer) {
            const form = new FormData()
            form.append('file', new Blob([target.buffer], { type: 'image/jpeg' }), 'input.jpg')
            const upRes = await axios.post('https://tmpfiles.org/api/v1/upload', form, { timeout: 25000 })
            const rawLink = upRes?.data?.data?.url || ''
            sourceUrl = rawLink.includes('tmpfiles.org/') ? rawLink.replace('tmpfiles.org/', 'tmpfiles.org/dl/') : rawLink
            if (!sourceUrl) throw new Error('Gagal mengunggah gambar sementara')
        }

        const apiUrl = `https://api-cloud.my.id/tools/toblur?url=${encodeURIComponent(sourceUrl)}&type=${encodeURIComponent(target.type)}&radius=${target.radius}&json=0`
        const res = await axios.get(apiUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
            validateStatus: () => true
        })

        if (res.status < 200 || res.status >= 300) {
            throw new Error(`API mengembalikan status ${res.status}`)
        }

        const contentType = String(res.headers['content-type'] || '').toLowerCase()
        let outBuffer = null

        if (contentType.startsWith('image/')) {
            outBuffer = Buffer.from(res.data)
        } else {
            const jsonData = JSON.parse(Buffer.from(res.data).toString('utf8'))
            const resultUrl = extractImageUrlFromJson(jsonData)
            if (!resultUrl) throw new Error('URL hasil blur tidak ditemukan pada respons API')
            const imgRes = await axios.get(resultUrl, { responseType: 'arraybuffer', timeout: 30000 })
            outBuffer = Buffer.from(imgRes.data)
        }

        await sock.sendMessage(
            m.chat,
            {
                image: outBuffer,
                caption: `✅ *BLUR BERHASIL*\n\n• *Type:* ${target.type}\n• *Radius:* ${target.radius}`
            },
            { quoted: m }
        )
    } catch (error) {
        console.error('TobBlur Plugin Error:', error)
        await m.reply('❌ *GAGAL*\n\n> ' + error.message)
    }
}

export { pluginConfig as config, handler }