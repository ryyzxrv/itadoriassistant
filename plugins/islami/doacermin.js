/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doacermin",
  alias: [],
  category: "islami",
  description: 'Doa ketika bercermin',
  usage: '.doacermin',
  example: '.doacermin',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🪞 *DOA BERCERMIN*\\nاَللّٰهُمَّ كَمَا حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي\\nArtinya: Ya Allah, sebagaimana Engkau telah memperindah rupaku, maka perindahlah pula akhlakku.');
}

export { pluginConfig as config, handler };
