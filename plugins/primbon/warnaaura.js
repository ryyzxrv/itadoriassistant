/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "warnaaura",
  alias: [],
  category: "primbon",
  description: 'Cek warna aura harianmu',
  usage: '.warnaaura [nama]',
  example: '.warnaaura [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['🌸 Rose Pink — Penuh kasih & energi positif', '🔮 Violet — Kreatif & penuh inspirasi', '💙 Biru Safir — Tenang & bijaksana', '✨ Emas — Membawa hoki & percaya diri'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
