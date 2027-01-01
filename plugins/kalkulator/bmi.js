/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "bmi",
  alias: [],
  category: "kalkulator",
  description: 'Hitung indeks massa tubuh BMI (.bmi berat_kg tinggi_cm)',
  usage: '.bmi',
  example: '.bmi',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const [w,h]=(m.text||"").split(/\s+/).map(Number);if(!w||!h)return m.reply("Format: .bmi <kg> <cm>");const v=w/((h/100)**2);const s=v<18.5?"Kurus":v<25?"Ideal":v<30?"Gemuk":"Obesitas";return m.reply(`⚖️ *BMI:* *${v.toFixed(1)}* (${s})`);
}

export { pluginConfig as config, handler };
