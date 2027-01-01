/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "primbonkarir",
  alias: [],
  category: "primbon",
  description: 'Cek arah karir yang cocok',
  usage: '.primbonkarir [nama]',
  example: '.primbonkarir [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Bidang kreatif, teknologi, dan komunikasi sangat cocok!', 'Cocok di manajemen, bisnis mandiri, atau konsultan.', 'Punya bakat kuat di desain, edukasi, dan analisis.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
