/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "sifattgl",
  alias: [],
  category: "primbon",
  description: 'Sifat berdasarkan tanggal lahir',
  usage: '.sifattgl [nama]',
  example: '.sifattgl [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Mandiri, gigih, dan tidak mudah menyerah.', 'Peka terhadap sekitar, hangat, dan artistik.', 'Cerdas mencari solusi dan cepat akrab.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
