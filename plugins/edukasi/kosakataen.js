/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "kosakataen",
  alias: [],
  category: "edukasi",
  description: 'Kosakata bahasa Inggris sehari-hari',
  usage: '.kosakataen',
  example: '.kosakataen',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🇬🇧 *KOSAKATA HARIAN*\\n• Resilient: tangguh | Grateful: bersyukur\\n• Consistent: konsisten | Focus: fokus');
}

export { pluginConfig as config, handler };
