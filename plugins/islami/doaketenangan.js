/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doaketenangan",
  alias: [],
  category: "islami",
  description: 'Doa memohon ketenangan hati',
  usage: '.doaketenangan',
  example: '.doaketenangan',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🤍 *DOA KETENANGAN HATI*\\nرَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي\\nArtinya: Ya Tuhanku, lapangkanlah dadaku dan mudahkanlah urusanku.');
}

export { pluginConfig as config, handler };
