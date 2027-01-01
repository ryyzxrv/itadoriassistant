/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "antonim",
  alias: [],
  category: "edukasi",
  description: 'Contoh pasangan Antonim (lawan kata)',
  usage: '.antonim',
  example: '.antonim',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('📚 *ANTONIM*\\n• Panjang × Pendek | Cepat × Lambat\\n• Gelap × Terang | Kaya × Miskin\\n• Besar × Kecil | Awal × Akhir');
}

export { pluginConfig as config, handler };
