/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "inch2cm",
  alias: [],
  category: "kalkulator",
  description: 'Konversi Inci ke Sentimeter',
  usage: '.inch2cm',
  example: '.inch2cm',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const v=Number(m.text);if(!v)return m.reply("Contoh: .inch2cm 6");return m.reply(`📏 *${v} inci* = *${(v*2.54).toFixed(2)} cm*`);
}

export { pluginConfig as config, handler };
