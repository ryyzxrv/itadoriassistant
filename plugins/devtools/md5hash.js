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
  name: "md5hash",
  alias: [],
  category: "devtools",
  description: 'Buat hash MD5 dari teks',
  usage: '.md5hash <input>',
  example: '.md5hash <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan teks!");return m.reply(`🔐 *MD5:*\n\`${crypto.createHash("md5").update(m.text).digest("hex")}\``);
}

export { pluginConfig as config, handler };
