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
  name: "sha256hash",
  alias: [],
  category: "devtools",
  description: 'Buat hash SHA-256 dari teks',
  usage: '.sha256hash <input>',
  example: '.sha256hash <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan teks!");return m.reply(`🔐 *SHA-256:*\n\`${crypto.createHash("sha256").update(m.text).digest("hex")}\``);
}

export { pluginConfig as config, handler };
