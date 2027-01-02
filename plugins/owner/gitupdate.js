/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import config from '../../config.js'
import te from '../../src/lib/core/error.js'
import {
    checkForUpdate,
    performUpdate,
    setAutoUpdate,
    getGitUpdateStatus,
    describeResult,
    scheduleRestart,
} from '../../src/lib/system/git-update.js'

const pluginConfig = {
    name: 'gitupdate',
    alias: ['gitpull', 'pullupdate', 'cekupdate', 'checkupdate', 'updategit'],
    category: 'owner',
    description: 'Cek dan update bot dari repo git',
    usage: '.gitupdate [check|now|auto on/off|status]',
    example: '.gitupdate now',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    energi: 0,
    isEnabled: true
}

async function handler(m) {
    const prefix = m.prefix || config.command?.prefix || '.'
    const args = Array.isArray(m.args) && m.args.length
        ? m.args
        : String(m.text || '').trim().split(/\s+/).filter(Boolean)
    const action = String(args[0] || 'check').toLowerCase()

    try {
        if (action === 'auto') {
            const sub = String(args[1] || '').toLowerCase()
            if (!['on', 'off'].includes(sub)) {
                return m.reply(`Gunakan \`${prefix}gitupdate auto on\` atau \`${prefix}gitupdate auto off\`.`)
            }
            const on = setAutoUpdate(sub === 'on')
            await m.react('✅').catch(() => { })
            return m.reply(`✅ Auto update ${on ? 'ON' : 'OFF'}.`)
        }

        if (action === 'status') {
            const s = getGitUpdateStatus()
            const st = s.state || {}
            return m.reply(
                `✨ *ɢɪᴛ ᴜᴘᴅᴀᴛᴇ* ✨\n\n` +
                `╭┈┈⬡「 📋 *sᴛᴀᴛᴜs* 」\n` +
                `┃ Aktif    : ${s.enabled ? 'Ya' : 'Tidak'}\n` +
                `┃ Auto     : ${s.auto ? 'ON' : 'OFF'}\n` +
                `┃ Branch   : ${s.branch}\n` +
                `┃ Remote   : ${s.remote}\n` +
                `┃ Interval : ${s.intervalMinutes} menit\n` +
                `┃ Restart  : ${s.restart ? 'Ya' : 'Tidak'}\n` +
                `┃ Commit   : ${st.lastCommit || '-'}\n` +
                `┃ Cek akhir: ${st.lastCheck || '-'}\n` +
                `┃ Update   : ${st.lastUpdate || '-'}\n` +
                `╰┈┈⬡`
            )
        }

        if (action === 'now' || action === 'pull' || action === 'force') {
            await m.react('🕕').catch(() => { })
            await m.reply('🔄 Mengecek dan mengambil update...')
            const force = action === 'force' || args.includes('--force')
            const result = await performUpdate({ force })
            await m.react(result.updated ? '✅' : 'ℹ️').catch(() => { })
            if (!result.updated) {
                return m.reply(describeResult(result))
            }
            const restarted = getGitUpdateStatus().restart && scheduleRestart(4000)
            return m.reply(
                describeResult(result) +
                (restarted
                    ? '\n\n> Bot akan restart otomatis...'
                    : `\n\n> Restart manual: \`${prefix}restart\``)
            )
        }

        if (action === 'check') {
            await m.react('🕕').catch(() => { })
            const info = await checkForUpdate()
            if (!info.ok) {
                await m.react('⚠️').catch(() => { })
                return m.reply(`❌ ${info.error || 'Gagal cek update.'}`)
            }
            if (!info.available) {
                await m.react('✅').catch(() => { })
                return m.reply(
                    `✅ *Bot sudah paling baru*\n\n` +
                    `» Mode   : ${info.mode === 'zip' ? 'zip (replacebot)' : 'git'}\n` +
                    `» Branch : ${getGitUpdateStatus().branch}\n` +
                    `» Commit : ${info.localCommit || '-'}`
                )
            }
            await m.react('🔔').catch(() => { })
            return m.reply(
                `🔔 *ᴜᴘᴅᴀᴛᴇ ᴛᴇʀsᴇᴅɪᴀ* 🔔\n\n` +
                `» Mode    : ${info.mode === 'zip' ? 'zip (replacebot)' : 'git'}\n` +
                `» Sekarang: ${info.localCommit || '-'}\n` +
                `» Terbaru : ${info.remoteCommit || '-'}\n` +
                (info.subject ? `» Pesan   : ${info.subject}\n` : '') +
                `» Kurang  : ${info.behind || 1} commit\n` +
                (info.dirty ? `\n⚠️ Working tree kotor, commit dulu sebelum update.\n` : '') +
                `\n> Ketik \`${prefix}gitupdate now\` untuk update.`
            )
        }

        return m.reply(
            `✨ *ɢɪᴛ ᴜᴘᴅᴀᴛᴇ* ✨\n\n` +
            `╭┈┈⬡「 📖 *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ* 」\n` +
            `┃ \`${prefix}gitupdate check\` — cek update\n` +
            `┃ \`${prefix}gitupdate now\` — ambil update\n` +
            `┃ \`${prefix}gitupdate status\` — status\n` +
            `┃ \`${prefix}gitupdate auto on|off\` — auto update\n` +
            `╰┈┈⬡`
        )
    } catch (error) {
        try { await m.react('☢').catch(() => { }) } catch { }
        try { await m.reply(te(m.prefix, m.command, m.pushName)) } catch { }
    }
}

export { pluginConfig as config, handler }
