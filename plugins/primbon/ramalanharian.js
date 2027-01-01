/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "ramalanharian",
  alias: [],
  category: "primbon",
  description: 'Ramalan suasana hari ini',
  usage: '.ramalanharian [nama]',
  example: '.ramalanharian [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Hari ini cocok untuk mulai hal baru — rezeki kecil menanti!', 'Fokus selesaikan 1 target penting, hasilnya memuaskan.', 'Ada kabar baik dari teman lama hari ini.', 'Jaga istirahat, keberuntungan meningkat di sore hari.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
