/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "singkatanid",
  alias: [],
  category: "edukasi",
  description: 'Daftar singkatan umum di Indonesia',
  usage: '.singkatanid',
  example: '.singkatanid',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('📝 *SINGKATAN UMUM*\\n• KTP: Kartu Tanda Penduduk | SIM: Surat Izin Mengemudi\\n• BPJS: Badan Penyelenggara Jaminan Sosial\\n• BMKG: Badan Meteorologi, Klimatologi, dan Geofisika');
}

export { pluginConfig as config, handler };
