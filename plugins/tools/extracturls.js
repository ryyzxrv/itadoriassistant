/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "extracturls",
  alias: [],
  category: "tools",
  description: 'Ekstrak semua link URL dari teks',
  usage: '.extracturls',
  example: '.extracturls',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const u=(m.text||"").match(/https?:\/\/[^\s]+/gi)||[];return m.reply(u.length?u.join("\n"):"Tidak ada URL ditemukan.");
}

export { pluginConfig as config, handler };
