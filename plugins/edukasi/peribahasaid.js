/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "peribahasaid",
  alias: [],
  category: "edukasi",
  description: 'Daftar peribahasa Indonesia & maknanya',
  usage: '.peribahasaid',
  example: '.peribahasaid',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('📜 *PERIBAHASA*\\n• Tong kosong nyaring bunyinya (banyak bicara minim ilmu)\\n• Sedia payung sebelum hujan (waspada sebelum masalah datang)');
}

export { pluginConfig as config, handler };
