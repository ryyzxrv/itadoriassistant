/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doahujan",
  alias: [],
  category: "islami",
  description: 'Doa ketika turun hujan',
  usage: '.doahujan',
  example: '.doahujan',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply("🌧️ *DOA TURUN HUJAN*\\nاَللّٰهُمَّ صَيِّبًا نَافِعًا\\n_Allahumma shayyiban nafi'a._\\nArtinya: Ya Allah, turunkanlah hujan yang bermanfaat.");
}

export { pluginConfig as config, handler };
