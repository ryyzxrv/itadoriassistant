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
  name: "unixtime",
  alias: [],
  category: "devtools",
  description: 'Konversi Unix Timestamp / lihat waktu sekarang',
  usage: '.unixtime <input>',
  example: '.unixtime <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const v=parseInt(m.text,10);if(!v)return m.reply(`🕒 *Unix Now:* \`${Math.floor(Date.now()/1000)}\`\n📅 ${new Date().toLocaleString("id-ID",{timeZone:"Asia/Makassar"})} WITA`);const d=new Date(v<1e12?v*1000:v);return m.reply(`📅 ${d.toLocaleString("id-ID",{timeZone:"Asia/Makassar"})} WITA`);
}

export { pluginConfig as config, handler };
