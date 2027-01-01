/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import crypto from "node:crypto";
const pluginConfig = {
  name: "wordcount",
  alias: [],
  category: "devtools",
  description: 'Hitung jumlah kata, huruf & baris',
  usage: '.wordcount <input>',
  example: '.wordcount <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan teks!");const w=m.text.trim().split(/\s+/).filter(Boolean).length;return m.reply(`📊 *ANALISIS TEKS*\n• Kata: *${w}*\n• Karakter: *${m.text.length}*\n• Baris: *${m.text.split("\n").length}*`);
}

export { pluginConfig as config, handler };
