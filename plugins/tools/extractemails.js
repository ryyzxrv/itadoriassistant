/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "extractemails",
  alias: [],
  category: "tools",
  description: 'Ekstrak semua alamat email dari teks',
  usage: '.extractemails',
  example: '.extractemails',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const e=(m.text||"").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/gi)||[];return m.reply(e.length?e.join("\n"):"Tidak ada email ditemukan.");
}

export { pluginConfig as config, handler };
