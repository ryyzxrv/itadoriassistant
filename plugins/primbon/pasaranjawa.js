/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "pasaranjawa",
  alias: [],
  category: "primbon",
  description: 'Info 5 Pasaran Jawa (Legi, Pahing, Pon, Wage, Kliwon)',
  usage: '.pasaranjawa [nama]',
  example: '.pasaranjawa [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Legi (Manis/Timur) • Pahing (Selatan) • Pon (Barat) • Wage (Utara) • Kliwon (Tengah)'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
