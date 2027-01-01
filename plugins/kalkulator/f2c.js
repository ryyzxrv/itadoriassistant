/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "f2c",
  alias: [],
  category: "kalkulator",
  description: 'Konversi Fahrenheit ke Celsius',
  usage: '.f2c',
  example: '.f2c',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const f=Number(m.text);if(isNaN(f)||!m.text)return m.reply("Contoh: .f2c 86");return m.reply(`🌡️ *${f}°F* = *${((f-32)*5/9).toFixed(2)}°C*`);
}

export { pluginConfig as config, handler };
