/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doasesudahmakan",
  alias: [],
  category: "islami",
  description: 'Doa sesudah makan beserta artinya',
  usage: '.doasesudahmakan',
  example: '.doasesudahmakan',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🍽️ *DOA SESUDAH MAKAN*\\nاَلْحَمْدُ لِلّٰهِ الَّذِيْ اَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مِنَ الْمُسْلِمِيْنَ\\nArtinya: Segala puji bagi Allah yang telah memberi kami makan dan minum serta menjadikan kami golongan orang muslim.');
}

export { pluginConfig as config, handler };
