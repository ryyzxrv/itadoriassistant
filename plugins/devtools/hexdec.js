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
  name: "hexdec",
  alias: [],
  category: "devtools",
  description: 'Decode Hexadecimal ke teks',
  usage: '.hexdec <input>',
  example: '.hexdec <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan Hex!");return m.reply(Buffer.from(m.text.replace(/\s+/g,""),"hex").toString("utf8"));
}

export { pluginConfig as config, handler };
