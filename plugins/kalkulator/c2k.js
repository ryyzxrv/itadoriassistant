/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "c2k",
  alias: [],
  category: "kalkulator",
  description: 'Konversi Celsius ke Kelvin',
  usage: '.c2k',
  example: '.c2k',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const c=Number(m.text);if(isNaN(c)||!m.text)return m.reply("Contoh: .c2k 25");return m.reply(`🌡️ *${c}°C* = *${(c+273.15).toFixed(2)} K*`);
}

export { pluginConfig as config, handler };
