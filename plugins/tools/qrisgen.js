import axios from 'axios'

const pluginConfig = {
    name: 'qrisgen',
    alias: ['qris', 'generatorqris'],
    category: 'tools',
    description: 'Membuat atau menghasilkan kode QRIS kustom secara otomatis',
    usage: '.qrisgen <nominal> | <nama_merchant>',
    example: '.qrisgen 10000 | Toko Berkah',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

async function handler(m, { sock, conn, text, usedPrefix, command }) {
    const client = sock || conn

    try {
        if (!text) {
            return m.reply(`*Format Salah!*\n\nContoh:\n*${usedPrefix + command} 10000 | Toko Berkah*`)
        }

        const args = text.split('|').map(v => v.trim())
        const nominal = args[0]
        const merchant = args[1] || 'Itadori Merchant'

        if (!nominal || isNaN(nominal)) {
            return m.reply(`❌ *Nominal harus berupa angka!*\n\nContoh:\n*${usedPrefix + command} 10000 | Toko Berkah*`)
        }

        await m.react('⏳')

        const API = 'https://api.azbry.com/api/tools/qrisgen'
        
        // Sesuaikan parameter query sesuai kebutuhan API target
        const response = await axios.get(API, {
            params: {
                nominal: nominal,
                merchant: merchant
            },
            timeout: 20000
        })

        const data = response?.data
        let imageUrl = data?.url || data?.result || data?.data?.url || data?.data

        if (Array.isArray(imageUrl)) {
            imageUrl = imageUrl[0]
        }

        if (!imageUrl || typeof imageUrl !== 'string') {
            throw new Error('Gagal mendapatkan tautan gambar QRIS dari server.')
        }

        const caption = 
            `💳 *QRIS GENERATOR SUCCESS*\n\n` +
            `💰 *Nominal:* Rp ${Number(nominal).toLocaleString('id-ID')}\n` +
            `🏪 *Merchant:* ${merchant}\n\n` +
            `> *✦ Powered by Azbry & Itadori AI*`

        await client.sendMessage(
            m.chat,
            {
                image: { url: imageUrl },
                caption: caption
            },
            { quoted: m }
        )

        await m.react('✅')
    } catch (error) {
        console.error('QrisGen Plugin Error:', error)
        await m.react('❌')
        await m.reply('❌ *GAGAL*\n\n> ' + (error.response?.data?.message || error.message))
    }
}

export { pluginConfig as config, handler }