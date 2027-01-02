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

const MAX_LIMIT = 1_000_000_000

const pluginConfig = {
    name: 'addlimit',
    alias: ['addenergi', 'tambahenergi', 'giveenergi', 'addenergy', 'tambahlimit', 'givelimit', 'addlimituser'],
    category: 'owner',
    description: 'Tambah atau atur limit user',
    usage: '.addlimit <jumlah> [@user|nomor|reply] | --unlimited',
    example: '.addlimit 100 @user',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true
}

function formatNumber(num) {
    if (num === -1) return '∞ Unlimited'
    return Number(num).toLocaleString('id-ID')
}

function parseAmount(token) {
    if (!token) return null
    const match = String(token).toLowerCase().match(/^(\d+)(rb|k|jt|m|b)?$/)
    if (!match) return null
    const mult = { rb: 1e3, k: 1e3, jt: 1e6, m: 1e6, b: 1e9 }[match[2] || ''] || 1
    const value = Math.floor(Number(match[1]) * mult)
    if (!Number.isSafeInteger(value) || value <= 0) return null
    return value
}

function isPhoneToken(token) {
    const trimmed = String(token || '').trim()
    if (!/^\+?\d+$/.test(trimmed)) return false
    const digits = trimmed.replace(/\D/g, '')
    if (digits.length < 9 || digits.length > 15) return false
    return /^(?:62|0|8)/.test(digits)
}

function targetStatus(targetJid, user) {
    try {
        if (config.isOwner?.(targetJid)) return '👑 Owner'
        if (config.isPremium?.(targetJid) || user?.isPremium) return '💎 Premium'
    } catch { }
    return '🆓 Member'
}

async function handler(m, { sock } = {}) {
    try {
        const db = getDatabase()
        const prefix = m.prefix || config.command?.prefix || '.'
        const rawTokens = Array.isArray(m.args) && m.args.length
            ? m.args
            : String(m.text || '').trim().split(/\s+/).filter(Boolean)
        const tokens = rawTokens.map((t) => String(t || '').trim()).filter(Boolean)

        const isUnlimited = tokens.some((t) => {
            const low = t.toLowerCase()
            return low === '--unlimited' || low === '--unli'
        })

        let amount = null
        let phoneDigits = null
        for (const token of tokens) {
            const low = token.toLowerCase()
            if (low === '--unlimited' || low === '--unli') continue
            if (token.startsWith('@')) continue
            if (isPhoneToken(token)) {
                if (!phoneDigits) phoneDigits = token.replace(/\D/g, '')
                continue
            }
            const parsed = parseAmount(token)
            if (parsed !== null && amount === null) amount = parsed
        }

        const participants = m?.groupMetadata?.participants || m?.groupMembers || []
        const normalizeNumber = (digits) => {
            if (digits.startsWith('0')) return '62' + digits.slice(1)
            if (digits.startsWith('8')) return '62' + digits
            return digits
        }
        const resolveJid = (raw) => {
            if (!raw) return null
            const resolved = resolveAnyLidToJid(raw, participants) || raw
            const local = String(resolved).split('@')[0].split(':')[0]
            const rawDigits = local.replace(/\D/g, '')
            if (!rawDigits) return null
            if (rawDigits.length > 15) return { invalid: true }
            const digits = normalizeNumber(rawDigits)
            if (digits.length > 15) return { invalid: true }
            return { jid: `${digits}@s.whatsapp.net`, digits }
        }

        const usage = () =>
            m.reply(
                `✨ *ᴀᴅᴅ ʟɪᴍɪᴛ* ✨\n\n` +
                `╭┈┈⬡「 📖 *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ* 」\n` +
                `┃ \`${prefix}addlimit <jumlah>\` — ke diri sendiri\n` +
                `┃ \`${prefix}addlimit <jumlah> @user\` — ke user lain\n` +
                `┃ \`${prefix}addlimit <jumlah> 628xxx\` — lewat nomor\n` +
                `┃ \`${prefix}addlimit --unlimited @user\` — unlimited\n` +
                `╰┈┈⬡\n\n` +
                `> Contoh: \`${prefix}addlimit 100\`\n` +
                `> Bisa pakai \`1k\` = 1.000, \`1m\` = 1.000.000.`
            )

        if (!isUnlimited && amount === null) {
            await m.react('❓').catch(() => { })
            return usage()
        }

        let rawTarget = null
        if (m.quoted?.sender) rawTarget = m.quoted.sender
        else if (Array.isArray(m.mentionedJid) && m.mentionedJid.length) rawTarget = m.mentionedJid[0]
        else if (phoneDigits) rawTarget = `${phoneDigits}@s.whatsapp.net`
        else rawTarget = m.sender

        const target = resolveJid(rawTarget)
        if (!target || target.invalid) {
            await m.react('⚠️').catch(() => { })
            return m.reply(
                `❌ *ɢᴀɢᴀʟ* ❌\n\n` +
                `> Nomor target tidak bisa dibaca.\n` +
                `> Coba reply pesan target atau tag orangnya.`
            )
        }

        const targetJid = target.jid
        const user = db.getUser(targetJid) || db.setUser(targetJid)
        if (!user) {
            await m.react('⚠️').catch(() => { })
            return m.reply(`❌ *ɢᴀɢᴀʟ* ❌\n\n> Data user tidak ditemukan.`)
        }

        const isOwnerTarget =
            (config.energi?.owner ?? -1) === -1 && config.isOwner?.(targetJid) === true
        if (!isUnlimited && (isOwnerTarget || user.energi === -1)) {
            await m.react('♾️').catch(() => { })
            return m.reply(
                `♾️ *ɪɴғᴏ* ♾️\n\n` +
                `> User @${target.digits} sudah *Unlimited*.\n` +
                `> ${isOwnerTarget ? 'Owner selalu unlimited.' : 'Limit unlimited tidak perlu ditambah.'}\n\n` +
                `> Untuk memasang limit angka, kurangi dulu dengan \`${prefix}delenergi\`.`,
                targetJid.endsWith('@s.whatsapp.net') ? { mentions: [targetJid] } : undefined
            )
        }

        let newEnergi
        if (isUnlimited) {
            db.setUser(targetJid, { energi: -1 })
            newEnergi = -1
        } else {
            const currentRaw = Number(user.energi)
            const current = Number.isFinite(currentRaw) && currentRaw > 0 ? Math.floor(currentRaw) : 0
            newEnergi = Math.min(MAX_LIMIT, current + amount)
            db.setUser(targetJid, { energi: newEnergi })
        }

        const saved = await db.save()
        if (!saved) {
            await m.react('⚠️').catch(() => { })
            return m.reply(`❌ *ɢᴀɢᴀʟ* ❌\n\n> Limit gagal disimpan ke database. Coba lagi.`)
        }

        await m.react('✅').catch(() => { })
        const mention = targetJid.endsWith('@s.whatsapp.net') ? [targetJid] : []
        const status = targetStatus(targetJid, user)
        const detail = isUnlimited
            ? `┃ ♾️ Limit    : *Unlimited*`
            : `┃ ➕ Ditambah : *+${formatNumber(amount)}*\n` +
              `┃ ⚡ Limit    : *${formatNumber(newEnergi)}*`

        await m.reply(
            `✨ *ᴀᴅᴅ ʟɪᴍɪᴛ ʙᴇʀʜᴀsɪʟ* ✨\n\n` +
            `╭┈┈⬡「 📋 *ᴅᴇᴛᴀɪʟ* 」\n` +
            `┃ 👤 User   : @${target.digits}\n` +
            `┃ 🏷️ Status : ${status}\n` +
            `${detail}\n` +
            `╰┈┈⬡\n\n` +
            `> Tersimpan ke database.`,
            mention.length ? { mentions: mention } : undefined
        )
    } catch (error) {
        try { await m.react('☢').catch(() => { }) } catch { }
        try { await m.reply(te(m.prefix, m.command, m.pushName)) } catch { }
    }
}

export { pluginConfig as config, handler }
