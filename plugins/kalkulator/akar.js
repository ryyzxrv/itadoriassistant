/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "akar",
  alias: [],
  category: "kalkulator",
  description: 'Hitung akar kuadrat suatu angka',
  usage: '.akar',
  example: '.akar',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const n=Number(m.text);if(isNaN(n)||n<0||!m.text)return m.reply("Contoh: .akar 144");return m.reply(`🧮 *√${n}* = *${Math.sqrt(n).toFixed(4).replace(/\.?0+$/,"")}*`);
}

export { pluginConfig as config, handler };
