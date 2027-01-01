/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "primbonjodoh",
  alias: [],
  category: "primbon",
  description: 'Cek gambaran jodoh menurut primbon',
  usage: '.primbonjodoh [nama]',
  example: '.primbonjodoh [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Orangnya perhatian, humoris, dan dewasa dalam bersikap.', 'Sosok yang tenang, pekerja keras, dan setia.', 'Ceria, suportif, dan bikin hari-hari terasa ringan.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
