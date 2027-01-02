import axios from 'axios'

const pluginConfig = {
    name: 'reactwa',
    alias: ['reactionwa', 'wreact', 'reactwa-rch'],
    category: 'tools',
    description: 'Mengirim reaction ke pesan WhatsApp Channel menggunakan EdgeOne API',
    usage: '.reactwa <link> <emoji>',
    example: '.reactwa https://whatsapp.com/channel/xxxx/123 😘',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

async function handler(m, { sock, text, usedPrefix, command }) {
    if (!text) {
        throw `❀ *Cara penggunaan:*\n\n` +
            `${usedPrefix + command} <link> <emoji>\n\n` +
            `Contoh:\n` +
            `${usedPrefix + command} https://whatsapp.com/channel/xxxx/123 😘`
    }

    const parts = text.trim().split(/\s+/)
    const link = parts[0]
    const emoji = parts.slice(1).join(' ').trim()

    if (!link) {
        throw `❌ Link WhatsApp Channel tidak ditemukan.`
    }

    if (!/^https?:\/\/(www\.)?whatsapp\.com\/channel\/[^\/]+\/\d+/i.test(link)) {
        throw `❌ Link tidak valid.\n\nContoh:\n${usedPrefix + command} https://whatsapp.com/channel/xxxx/123 😘`
    }

    if (!emoji) {
        throw `❌ Emoji belum diberikan.\n\nContoh:\n${usedPrefix + command} ${link} 😘`
    }

    // Menggunakan API Key langsung di dalam plugin
    const apiKey = 'FFZ6LNJL'

    await m.reply('⏳ Mengirim reaction...')

    try {
        const response = await axios.post(
            'https://reaction-whatsapp.edgeone.dev/react',
            {
                link: link,
                emoji: emoji
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                timeout: 30000
            }
        )

        const data = response.data

        let resultText = '✅ *Reaction berhasil dikirim!*'

        if (data && typeof data === 'object') {
            if (data.message) {
                resultText += `\n\n${data.message}`
            }

            if (data.status) {
                resultText += `\nStatus: ${data.status}`
            }

            if (data.emoji) {
                resultText += `\nEmoji: ${data.emoji}`
            }
        }

        await m.reply(resultText)

    } catch (error) {
        let msg = 'Gagal mengirim reaction.'

        if (error.response) {
            const status = error.response.status
            const data = error.response.data

            if (status === 401) {
                msg = 'API Key tidak valid atau sudah expired.'
            } else if (status === 400) {
                msg = 'Request ditolak. Pastikan link dan emoji benar.'
            } else if (status === 403) {
                msg = 'Akses ditolak oleh API.'
            } else if (status === 429) {
                msg = 'Terlalu banyak request. Coba lagi nanti.'
            } else if (data) {
                if (typeof data === 'string') {
                    msg = data
                } else if (data.message) {
                    msg = data.message
                } else if (data.error) {
                    msg = data.error
                }
            }

            msg += `\n\nHTTP Status: ${status}`

        } else if (error.code === 'ECONNABORTED') {
            msg = 'Request timeout. Server API terlalu lama merespons.'
        } else if (error.message) {
            msg = error.message
        }

        await m.reply(
            `❌ *Reaction gagal!*\n\n${msg}`
        )
    }
}

export { pluginConfig as config, handler }