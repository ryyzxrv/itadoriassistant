/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
    name: 'restart',
    alias: ['reset', 'reboot', 'restartbot'],
    category: 'owner',
    description: 'Restart bot process (real restart)',
    usage: '.restart',
    example: '.restart',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 0,
    isEnabled: true
}

async function handler(m) {
    if (!process.env.SUPERVISED) {
        return m.reply('⚠️ Bot belum dijalankan lewat start.js, jadi tidak di-restart supaya tidak mati.\nUbah startup jadi: node start.js')
    }
    await m.reply('🔄 Bot restart, tunggu 10-30 detik...')
    setTimeout(() => process.exit(42), 2000)
}

export { pluginConfig as config, handler }