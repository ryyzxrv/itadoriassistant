/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "primbonrezeki",
  alias: [],
  category: "primbon",
  description: 'Cek aliran rezeki menurut primbon',
  usage: '.primbonrezeki [nama]',
  example: '.primbonrezeki [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Rezeki lancar melalui kerja keras dan relasi baik.', 'Ada peluang tak terduga dari hobi yang kamu tekuni.', 'Tabungan stabil, hindari belanja impulsif minggu ini.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
