/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "wetonv3",
  alias: [],
  category: "primbon",
  description: 'Cek Weton & Pasaran Jawa (.weton YYYY-MM-DD)',
  usage: '.weton',
  example: '.weton',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const d=new Date(m.text);if(isNaN(d))return m.reply("Format: .weton 2005-08-17");const H=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],P=["Legi","Pahing","Pon","Wage","Kliwon"];const diff=Math.floor((d-new Date("1970-01-01"))/86400000);return m.reply(`🔮 *WETON JAWA*\n• Tanggal: ${m.text}\n• Weton: *${H[d.getDay()]} ${P[((diff%5)+5+3)%5]}*`);
}

export { pluginConfig as config, handler };
