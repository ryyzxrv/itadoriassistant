/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "claptext",
  alias: [],
  category: "tools",
  description: 'Sisipkan tepuk tangan 👏 di antara kata',
  usage: '.claptext',
  example: '.claptext',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan teks!");return m.reply(m.text.trim().split(/\s+/).join(" 👏 "));
}

export { pluginConfig as config, handler };
