/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "cekkhodam2",
  alias: [],
  category: "fun",
  description: 'Cek khodam penjaga namamu',
  usage: '.cekkhodam2 [nama]',
  example: '.cekkhodam2 [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Macan Putih', 'Naga Emas', 'Kucing Oren Sakti', 'Elang Kristal', 'Rubah Ekor Sembilan', 'Singa Api', 'Serigala Bulan', 'Raja Kodok'];const who=m.text||m.pushName||"Kamu";return m.reply(`🎲 *${pluginConfig.name.toUpperCase()}*\n> *${who}*: *${P[Math.floor(Math.random()*P.length)]}*`);
}

export { pluginConfig as config, handler };
