/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "unsurkimia",
  alias: [],
  category: "edukasi",
  description: 'Simbol unsur kimia penting sehari-hari',
  usage: '.unsurkimia',
  example: '.unsurkimia',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🧪 *UNSUR PENTING*\\n• H2O: Air | NaCl: Garam | CO2: Karbon dioksida | O2: Oksigen | Au: Emas | Fe: Besi');
}

export { pluginConfig as config, handler };
