/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doakesembuhan",
  alias: [],
  category: "islami",
  description: 'Doa menjenguk / memohon kesembuhan',
  usage: '.doakesembuhan',
  example: '.doakesembuhan',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('💚 *DOA KESEMBUHAN*\\nاَللّٰهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَأْسَ اشْفِ أَنْتَ الشَّافِي\\nArtinya: Ya Allah Tuhan seluruh manusia, hilangkanlah penyakit dan sembuhkanlah, Engkaulah Maha Penyembuh.');
}

export { pluginConfig as config, handler };
