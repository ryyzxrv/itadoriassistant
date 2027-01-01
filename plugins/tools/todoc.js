const pluginConfig = {
    name: "todoc",
    alias: ["doc"],
    category: "tools",
    description: "Kirim media sebagai dokumen",
    usage: ".todoc [nama-file]",
    example: ".todoc arsip",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

function safeFileName(value) {
    return String(value || '')
        .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120)
}

async function handler(m, { conn, sock, text, args, usedPrefix, command }) {
    const client = conn || sock
    const source = m.quoted?.isMedia ? m.quoted : (m.isMedia ? m : null)

    if (!source) {
        return m.reply(`Reply media atau kirim media dengan caption ${usedPrefix || '.'}${command || 'todoc'}`)
    }

    await m.react('⏳')
    try {
        if (typeof source.download !== 'function') throw new Error('Media tidak dapat diunduh')
        const buffer = await source.download()
        if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error('Buffer media tidak valid')

        const mime = source.mimetype || source.msg?.mimetype || m.mimetype || 'application/octet-stream'
        const originalName = source.fileName || source.filename || ''
        let ext = 'bin'

        if (/^image\/jpeg/i.test(mime)) ext = 'jpg'
        else if (/^image\/png/i.test(mime)) ext = 'png'
        else if (/^image\/gif/i.test(mime)) ext = 'gif'
        else if (/^image\/webp/i.test(mime) || /sticker/i.test(source.mtype || '')) ext = 'webp'
        else if (/^video\//i.test(mime)) ext = 'mp4'
        else if (/^audio\/mpeg/i.test(mime)) ext = 'mp3'
        else if (/^audio\/ogg/i.test(mime)) ext = 'ogg'
        else if (/pdf/i.test(mime)) ext = 'pdf'
        else if (/zip/i.test(mime)) ext = 'zip'

        const head = buffer.subarray(0, 12)
        const hex = head.toString('hex')
        if (hex.startsWith('ffd8')) ext = 'jpg'
        else if (hex.startsWith('89504e47')) ext = 'png'
        else if (hex.startsWith('47494638')) ext = 'gif'
        else if (hex.startsWith('52494646') && buffer.subarray(8, 12).toString() === 'WEBP') ext = 'webp'
        else if (buffer.subarray(4, 8).toString() === 'ftyp') ext = 'mp4'
        else if (hex.startsWith('25504446')) ext = 'pdf'

        const custom = safeFileName(text || (args || []).join(' ') || '')
        let fileName = custom
        if (custom) {
            if (!/\.[a-z0-9]{1,10}$/i.test(custom)) fileName = `${custom}.${ext}`
        } else if (originalName) {
            fileName = safeFileName(originalName) || `media.${ext}`
        } else {
            fileName = `media_${Date.now()}.${ext}`
        }

        await client.sendMessage(m.chat, {
            document: buffer,
            mimetype: mime,
            fileName
        }, { quoted: m })
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        return m.reply(`❌ Gagal mengirim media sebagai dokumen:\n> ${error.message || error}`)
    }
}

export { pluginConfig as config, handler }
