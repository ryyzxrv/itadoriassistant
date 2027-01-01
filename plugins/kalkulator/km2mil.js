/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "km2mil",
  alias: [],
  category: "kalkulator",
  description: 'Konversi Kilometer ke Mil',
  usage: '.km2mil',
  example: '.km2mil',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const v=Number(m.text);if(!v)return m.reply("Contoh: .km2mil 10");return m.reply(`📏 *${v} km* = *${(v*0.621371).toFixed(3)} mil*`);
}

export { pluginConfig as config, handler };
