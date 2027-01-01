/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "ibukotaprov",
  alias: [],
  category: "edukasi",
  description: 'Daftar ibu kota provinsi di Indonesia',
  usage: '.ibukotaprov',
  example: '.ibukotaprov',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🇮🇩 *IBU KOTA PROVINSI (CONTOH)*\\n• Jawa Timur: Surabaya | Jawa Barat: Bandung\\n• Jawa Tengah: Semarang | Bali: Denpasar\\n• Sulsel: Makassar | Sumut: Medan | Kaltim: Samarinda');
}

export { pluginConfig as config, handler };
