/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "sinonim",
  alias: [],
  category: "edukasi",
  description: 'Contoh pasangan Sinonim (persamaan kata)',
  usage: '.sinonim',
  example: '.sinonim',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('📚 *SINONIM*\\n• Besar = Raya | Cepat = Laju\\n• Pintar = Cerdas | Indah = Elok\\n• Sedih = Pilu | Berani = Tangguh');
}

export { pluginConfig as config, handler };
