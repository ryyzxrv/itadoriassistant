/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doamasukrumah",
  alias: [],
  category: "islami",
  description: 'Doa masuk rumah beserta artinya',
  usage: '.doamasukrumah',
  example: '.doamasukrumah',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🏠 *DOA MASUK RUMAH*\\nاَللّٰهُمَّ اِنِّيْ اَسْئَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ\\nArtinya: Ya Allah, sesungguhnya aku mohon kepada-Mu kebaikan tempat masuk dan tempat keluar.');
}

export { pluginConfig as config, handler };
