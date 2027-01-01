/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "kosakatajp",
  alias: [],
  category: "edukasi",
  description: 'Kosakata bahasa Jepang sehari-hari',
  usage: '.kosakatajp',
  example: '.kosakatajp',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🇯🇵 *KOSAKATA JEPANG*\\n• Ohayou: Selamat pagi | Arigatou: Terima kasih\\n• Ganbatte: Semangat | Sumimasen: Permisi/Maaf');
}

export { pluginConfig as config, handler };
