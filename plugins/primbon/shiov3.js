/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "shiov3",
  alias: [],
  category: "primbon",
  description: 'Cek Shio Tiongkok dari tahun lahir (.shio 2005)',
  usage: '.shio',
  example: '.shio',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const y=parseInt(m.text,10);if(!y)return m.reply("Contoh: .shio 2005");const S=["Monyet","Ayam","Anjing","Babi","Tikus","Kerbau","Macan","Kelinci","Naga","Ular","Kuda","Kambing"];return m.reply(`🐉 Tahun *${y}* bershio: *${S[y%12]}*`);
}

export { pluginConfig as config, handler };
