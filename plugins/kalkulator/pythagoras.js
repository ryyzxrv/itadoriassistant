/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "pythagoras",
  alias: [],
  category: "kalkulator",
  description: 'Hitung sisi miring segitiga siku-siku (.pythagoras 3 4)',
  usage: '.pythagoras',
  example: '.pythagoras',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const [a,b]=(m.text||"").split(/\s+/).map(Number);if(!a||!b)return m.reply("Format: .pythagoras <a> <b>");return m.reply(`📐 Sisi miring c = *${Math.hypot(a,b).toFixed(3).replace(/\.?0+$/,"")}*`);
}

export { pluginConfig as config, handler };
