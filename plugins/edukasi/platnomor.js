/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "platnomor",
  alias: [],
  category: "edukasi",
  description: 'Daftar kode plat nomor kendaraan Indonesia',
  usage: '.platnomor',
  example: '.platnomor',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🚗 *PLAT NOMOR INDONESIA*\\n• B: Jakarta | D: Bandung | L: Surabaya | N: Malang\\n• H: Semarang | AB: Yogyakarta | DK: Bali | DD: Makassar');
}

export { pluginConfig as config, handler };
