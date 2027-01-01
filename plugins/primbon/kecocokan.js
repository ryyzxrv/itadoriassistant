/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "kecocokan",
  alias: [],
  category: "primbon",
  description: 'Cek tingkat kecocokan 2 nama',
  usage: '.kecocokan [nama]',
  example: '.kecocokan [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['94% — Sangat cocok, saling melengkapi!', '82% — Harmonis kalau komunikasi lancar.', '76% — Seru dan penuh warna!', '88% — Chemistry kuat dan awet!'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
