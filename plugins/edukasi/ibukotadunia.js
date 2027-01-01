/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "ibukotadunia",
  alias: [],
  category: "edukasi",
  description: 'Daftar ibu kota negara populer',
  usage: '.ibukotadunia',
  example: '.ibukotadunia',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🌍 *IBU KOTA DUNIA*\\n• Indonesia: Jakarta | Jepang: Tokyo\\n• Korea Selatan: Seoul | Inggris: London\\n• Prancis: Paris | Jerman: Berlin\\n• AS: Washington D.C. | Turki: Ankara');
}

export { pluginConfig as config, handler };
