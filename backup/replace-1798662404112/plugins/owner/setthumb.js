/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'
import { getThumbUrl } from '../../src/lib/core/media.js'
import config from '../../config.js'

const pluginConfig = {
    name: 'setthumb',
    alias: ['setmedia', 'cekmedia'],
    category: 'owner',
    description: 'Mengatur URL thumbnail bot',
    usage: '.setthumb <key> <url>',
    example: '.setthumb menu https://example.com/menu.jpg',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true
}

const isUrl = (v) => /^https?:\/\/\S+$/i.test(v || '')

async function handler(m, { args }) {
    const db = getDatabase()
    const thumbKeys = Object.keys(config.thumbUrl || {})
    const [key, value] = args

    if (!key) {
        const rows = thumbKeys.map((k) => `• ${k}: ${getThumbUrl(k) || '-'}`)
        const featurePool = db.setting('featureThumbs') || config.featureThumbs || []
        return m.reply(
            `🖼️ *MEDIA BOT*\n\n${rows.join('\n')}\n\n` +
            `Banner fitur acak: *${featurePool.length} gambar*\n` +
            `Tambah: \`${m.prefix}setthumb feature <url>\`\n` +
            `Reset pool: \`${m.prefix}setthumb feature reset\`\n` +
            `Ubah key: \`${m.prefix}setthumb <key> <url>\`\nHapus override: \`${m.prefix}setthumb <key> reset\``
        )
    }

    if (key.toLowerCase() === 'feature') {
        const rawPool = db.setting('featureThumbs') || config.featureThumbs || []
        const currentPool = Array.isArray(rawPool) ? rawPool : (config.featureThumbs || [])
        if (value === 'list' || !value) {
            return m.reply(`🖼️ *BANNER FITUR ACAK*\n\n${currentPool.map((url, i) => `${i + 1}. ${url}`).join('\n') || 'Belum ada gambar.'}`)
        }
        if (value === 'reset') {
            db.setting('featureThumbs', config.featureThumbs || [])
            const saved = await db.save()
            if (!saved) return m.reply('❌ Gagal menyimpan reset banner.')
            return m.reply('♻️ Pool banner fitur dikembalikan ke konfigurasi default.')
        }
        if (!isUrl(value)) return m.reply(`❌ URL tidak valid. Contoh: \`${m.prefix}setthumb feature https://example.com/banner.jpg\``)
        if (currentPool.length >= 20) return m.reply('❌ Maksimal 20 gambar banner agar konfigurasi tetap ringan.')
        const nextPool = [...new Set([...currentPool, value])]
        db.setting('featureThumbs', nextPool)
        const saved = await db.save()
        if (!saved) return m.reply('❌ Gagal menyimpan banner ke database.')
        return m.reply(`✅ Banner fitur ditambahkan. Total: *${nextPool.length} gambar*.`)
    }

    const name = key === 'ppkosong' ? 'ppKosong' : key
    const valid = [...thumbKeys]
    if (!valid.includes(name)) {
        return m.reply(`❌ Key tidak dikenal.\nPilihan: ${valid.join(', ')}`)
    }

    const current = { ...(db.setting('mediaUrl') || {}) }

    if (value === 'reset') {
        delete current[name]
        db.setting('mediaUrl', current)
        const saved = await db.save()
        if (!saved) return m.reply('❌ Gagal menyimpan perubahan ke database.')
        return m.reply(`♻️ Override *${name}* dihapus, kembali memakai config.js`)
    }

    if (!isUrl(value)) {
        return m.reply(`❌ URL tidak valid.\nContoh: \`${m.prefix}setthumb ${name} https://example.com/file\``)
    }

    current[name] = value
    db.setting('mediaUrl', current)
    const saved = await db.save()
    if (!saved) return m.reply('❌ Gagal menyimpan perubahan ke database.')
    return m.reply(`✅ *${name}* diatur ke:\n${value}`)
}

export { pluginConfig as config, handler }
