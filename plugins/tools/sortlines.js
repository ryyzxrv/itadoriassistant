/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "sortlines",
  alias: [],
  category: "tools",
  description: 'Urutkan baris teks secara alfabet A-Z',
  usage: '.sortlines',
  example: '.sortlines',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan beberapa baris teks!");return m.reply(m.text.split("\n").map(s=>s.trim()).filter(Boolean).sort((a,b)=>a.localeCompare(b)).join("\n"));
}

export { pluginConfig as config, handler };
