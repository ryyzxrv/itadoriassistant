/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'
import { getThumbUrl, getFeatureThumbs } from '../../src/lib/core/media.js'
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

    if (key === 'feature') {
        const current = getFeatureThumbs();
        if (!value || value === 'list') return m.reply(`🖼️ *POOL BANNER COMMAND*\n\n${current.map((url, i) => `${i + 1}. ${url}`).join('\n') || 'Belum ada banner.'}\n\nTambah: \`${m.prefix}setthumb feature <url>\`\nReset: \`${m.prefix}setthumb feature reset\``);
        if (value === 'reset') {
            db.setting('featureThumbs', []);
            const saved = await db.save();
            return m.reply(saved ? '♻️ Pool banner kembali ke daftar default.' : '❌ Gagal menyimpan perubahan.');
        }
        const url = value;
        if (!isUrl(url)) return m.reply(`❌ URL tidak valid. Contoh: \`${m.prefix}setthumb feature https://example.com/banner.jpg\``);
        const next = [...new Set([...current, url])];
        db.setting('featureThumbs', next);
        const saved = await db.save();
        return m.reply(saved ? `✅ Banner ditambahkan. Total: *${next.length}*` : '❌ Gagal menyimpan perubahan.');
    }

    if (!key) {
        const rows = thumbKeys.map((k) => `• ${k}: ${getThumbUrl(k) || '-'}`)
        return m.reply(
            `🖼️ *MEDIA BOT*\n\n${rows.join('\n')}\n\n` +
            `Ubah: \`${m.prefix}setthumb <key> <url>\`\nHapus override: \`${m.prefix}setthumb <key> reset\``
        )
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
        await db.save()
        return m.reply(`♻️ Override *${name}* dihapus, kembali memakai config.js`)
    }

    if (!isUrl(value)) {
        return m.reply(`❌ URL tidak valid.\nContoh: \`${m.prefix}setthumb ${name} https://example.com/file\``)
    }

    current[name] = value
    db.setting('mediaUrl', current)
    await db.save()
    return m.reply(`✅ *${name}* diatur ke:\n${value}`)
}

export { pluginConfig as config, handler }
