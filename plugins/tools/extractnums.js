/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "extractnums",
  alias: [],
  category: "tools",
  description: 'Ekstrak semua angka dari teks',
  usage: '.extractnums',
  example: '.extractnums',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const n=(m.text||"").match(/\d+(\.\d+)?/g)||[];return m.reply(n.length?n.join(", "):"Tidak ada angka ditemukan.");
}

export { pluginConfig as config, handler };
