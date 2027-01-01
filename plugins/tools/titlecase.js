/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "titlecase",
  alias: [],
  category: "tools",
  description: 'Ubah awal setiap kata jadi huruf kapital',
  usage: '.titlecase',
  example: '.titlecase',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan teks!");return m.reply(m.text.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()));
}

export { pluginConfig as config, handler };
