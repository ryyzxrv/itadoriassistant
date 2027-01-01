/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "angkahoki",
  alias: [],
  category: "primbon",
  description: 'Cek angka keberuntungan hari ini',
  usage: '.angkahoki [nama]',
  example: '.angkahoki [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Angka hokimu hari ini: *7, 14, 29*', 'Angka hokimu hari ini: *3, 18, 42*', 'Angka hokimu hari ini: *9, 21, 33*', 'Angka hokimu hari ini: *5, 16, 27*'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
