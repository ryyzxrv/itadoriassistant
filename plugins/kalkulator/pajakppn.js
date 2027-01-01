/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "pajakppn",
  alias: [],
  category: "kalkulator",
  description: 'Hitung PPN 11% dari harga',
  usage: '.pajakppn',
  example: '.pajakppn',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const h=Number(m.text);if(!h)return m.reply("Format: .pajakppn <harga>");const p=h*0.11;return m.reply(`🧾 Harga: Rp${h.toLocaleString("id-ID")}\n📊 PPN 11%: Rp${p.toLocaleString("id-ID")}\n✅ Total: *Rp${(h+p).toLocaleString("id-ID")}*`);
}

export { pluginConfig as config, handler };
