/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import config from '../../config.js'
import { getDatabase } from '../../src/lib/data/database.js'
import { resolveAnyLidToJid } from '../../src/lib/core/lid.js'
import te from '../../src/lib/core/error.js'
const pluginConfig = {
    name: 'addlimitall',
    alias: ['addenergiall', 'addenergianall', 'bonusenergiall', 'bonuslimitall', 'tambahlimitall'],
    category: 'owner',
    description: 'Menambahkan limit ke semua member grup',
    usage: '.addlimitall <jumlah>',
    example: '.addlimitall 50',
    isOwner: true,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock } = {}) {
    try {
        const amount = parseInt(m.args?.[0])

        if (isNaN(amount) || amount <= 0) {
            return m.reply(
                `✨ *ᴀᴅᴅ ʟɪᴍɪᴛ ᴀʟʟ* ✨\n\n` +
                `> Masukkan jumlah limit yang ingin ditambahkan.\n\n` +
                `\`Contoh: ${m.prefix}addlimitall 50\``
            )
        }

        const groupMeta = m.groupMetadata
        const participants = groupMeta?.participants || []

        if (participants.length === 0) {
            return m.reply(`❌ *ɢᴀɢᴀʟ* ❌\n\n> Tidak ada member di grup ini`)
        }

        await m.react('🕕').catch(() => { })
        const db = getDatabase()
        const seen = new Set()
        let successCount = 0
        let skipped = 0

        for (const participant of participants) {
            const raw = participant.jid || participant.id || participant.lid
            const resolved = resolveAnyLidToJid(raw, participants) || raw
            const digits = String(resolved || '').split('@')[0].split(':')[0].replace(/\D/g, '')
            if (!digits || digits.length > 15) {
                skipped++
                continue
            }
            const jid = `${digits}@s.whatsapp.net`
            if (seen.has(jid)) continue
            seen.add(jid)

            const user = db.getUser(jid) || db.setUser(jid)
            if (!user || user.energi === -1) {
                skipped++
                continue
            }
            db.updateEnergi(jid, amount)
            successCount++
        }

        const saved = await db.save()
        if (!saved) {
            await m.react('⚠️').catch(() => { })
            return m.reply(`❌ *ɢᴀɢᴀʟ* ❌\n\n> Limit gagal disimpan ke database. Coba lagi.`)
        }

        const gb = m?.groupMetadata
        await m.react('✅').catch(() => { })
        await m.reply(
            `✨ *ᴀᴅᴅ ʟɪᴍɪᴛ ᴀʟʟ ʙᴇʀʜᴀsɪʟ* ✨\n\n` +
            `╭┈┈⬡「 📋 *ᴅᴇᴛᴀɪʟ* 」\n` +
            `┃ 🏘️ Grup    : *${gb?.subject || '-'}*\n` +
            `┃ ➕ Ditambah : *+${Number(amount).toLocaleString('id-ID')}*\n` +
            `┃ 👥 Berhasil : *${successCount}* member\n` +
            `┃ ⏭️ Dilewati : *${skipped}* member\n` +
            `╰┈┈⬡\n\n` +
            `> Member unlimited tidak diubah.`
        )
    } catch (error) {
        try { await m.react('☢').catch(() => { }) } catch { }
        try { await m.reply(te(m.prefix, m.command, m.pushName)) } catch { }
    }
}

export { pluginConfig as config, handler }
