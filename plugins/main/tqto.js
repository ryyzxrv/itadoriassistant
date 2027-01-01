/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import config from '../../config.js'
import { sendItadoriNativeMenu } from '../../src/lib/core/native-menu.js'

const TQTO_THUMB_URL = "https://cdn.zass.in/LBvSfeCjtZ.jpeg"

const pluginConfig = {
    name: 'tqto',
    alias: ['thanksto', 'thanks', 'credits', 'kredit'],
    category: 'main',
    description: 'Menampilkan daftar kontributor & kreator Itadori Assistant',
    usage: '.tqto',
    example: '.tqto',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock, prefix }) {
    const p = prefix || m.prefix || '.'
    const botName = config.bot?.name || 'Itadori Assistant'
    const ownerName = config.owner?.name || 'Rayven'
    const version = config.bot?.version || '1.0'

    const credits = [
        { name: ownerName, role: 'Owner & Architect', icon: '👑' },
        { name: '@rexxhayanasidev/elaina-baileys', role: 'WhatsApp Baileys', icon: '⚙️' },
        { name: 'YannRzy', role: 'Creator / Dev KaguyaMD', icon: '👾' },
        { name: 'Zanspiw', role: 'Script Reviewer & YouTuber', icon: '👾' },
        { name: 'All Users & Supporters', role: 'Community', icon: '💖' },
    ]

    const contentText = [
        `—–·「 💐 *SPECIAL THANKS TO* 」·–—`,
        `   ✧ Bot Name  : *${botName}*`,
        `   ✧ Architect : *${ownerName}*`,
        `   ✧ Version   : v${version}`,
    ].join('\n')

    const footerText = [
        `—–·「 🌟 *KONTRIBUTOR* 」·–—`,
        ...credits.map((c) => `   ✧ ${c.icon} *${c.name}* — _${c.role}_`),
        ``,
        ` Enjoy the bot's features`,
    ].join('\n')

    const sections = [
        {
            title: 'list menu',
            rows: [
                { title: '📋 All Menu', description: 'Lihat semua daftar fitur bot', id: `${p}allmenu` },
                { title: '👤 Profile', description: 'Lihat kartu profil kamu', id: `${p}profile` },
                { title: '👑 Owner', description: 'Hubungi pemilik bot', id: `${p}owner` },
            ],
        },
    ]

    try {
        await sendItadoriNativeMenu(sock, m, {
            buttonId: 'tqto_menu',
            sections,
            pickerTitle: '✨ Pilih Menu',
            contentText,
            footerText,
            address: `CREDITS • ${botName}`,
            thumbUrl: TQTO_THUMB_URL,
        })
    } catch {
        await m.reply(`${contentText}\n\n${footerText}`)
    }
}

export { pluginConfig as config, handler }
