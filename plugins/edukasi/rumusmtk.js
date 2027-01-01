/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "rumusmtk",
  alias: [],
  category: "edukasi",
  description: 'Kumpulan rumus dasar Matematika',
  usage: '.rumusmtk',
  example: '.rumusmtk',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('📐 *RUMUS DASAR MATEMATIKA*\\n• Pythagoras: a² + b² = c²\\n• Kuadrat: x = (-b ± √(b²-4ac)) / 2a\\n• Deret Aritmatika: Un = a + (n-1)b\\n• Gradien: m = (y2-y1) / (x2-x1)');
}

export { pluginConfig as config, handler };
