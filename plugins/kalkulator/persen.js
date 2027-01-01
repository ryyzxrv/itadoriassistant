/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "persen",
  alias: [],
  category: "kalkulator",
  description: 'Hitung persentase (contoh: .persen 20 150000)',
  usage: '.persen',
  example: '.persen',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const [p,v]=(m.text||"").split(/\s+/).map(Number);if(!p||!v)return m.reply("Format: .persen <persen> <nilai>");return m.reply(`🧮 *${p}% dari ${v.toLocaleString("id-ID")}* = *${((p/100)*v).toLocaleString("id-ID")}*`);
}

export { pluginConfig as config, handler };
