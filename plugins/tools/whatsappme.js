const pluginConfig = {
    name: "whatsappme",
    alias: ["wame", "pesanme", "messageme", "chatme", "wme"],
    category: "tools",
    description: "Buat tautan wa.me dengan pesan otomatis",
    usage: ".wame <nomor/tag> [pesan]",
    example: ".wame 6281234567890 Halo!",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true
}

function normalizeNumber(value) {
    let number = String(value || '').replace(/[^0-9]/g, '')
    if (number.startsWith('0')) number = `62${number.slice(1)}`
    return number
}

async function handler(m, { text, args, usedPrefix, command }) {
    const parts = (args && args.length ? args : String(text || '').trim().split(/\s+/)).filter(Boolean)
    let targetNumber = null
    let messageText = ''

    if (m.mentionedJid?.length) {
        targetNumber = normalizeNumber(m.mentionedJid[0])
        messageText = parts.filter((part) => !/^@[0-9]+$/.test(part)).join(' ').trim()
    } else if (/^\+?\d{7,15}$/.test(parts[0] || '')) {
        targetNumber = normalizeNumber(parts[0])
        messageText = parts.slice(1).join(' ').trim()
    } else if (parts.length) {
        targetNumber = normalizeNumber(m.sender)
        messageText = parts.join(' ').trim()
    }

    if (!targetNumber) {
        targetNumber = normalizeNumber(m.sender)
    }

    if (!/^\d{7,15}$/.test(targetNumber)) {
        return m.reply(
            `Nomor tidak valid.\nFormat: ${usedPrefix || '.'}${command || 'wame'} <nomor/tag> [pesan]\nContoh: ${usedPrefix || '.'}${command || 'wame'} 6281234567890 Halo!`
        )
    }

    const waLink = `https://wa.me/${targetNumber}${messageText ? `?text=${encodeURIComponent(messageText)}` : ''}`

    await m.react('⏳')
    try {
        await m.reply(
            `*WhatsApp Link*\n\n` +
            `📱 Nomor: +${targetNumber}\n` +
            `${messageText ? `💬 Pesan: ${messageText}\n` : ''}` +
            `🔗 ${waLink}`
        )
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        return m.reply(`❌ Gagal membuat tautan WhatsApp:\n> ${error.message || error}`)
    }
}

export { pluginConfig as config, handler }
