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
  name: "slugify",
  alias: [],
  category: "devtools",
  description: 'Ubah judul menjadi URL slug rapi',
  usage: '.slugify <input>',
  example: '.slugify <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  if(!m.text)return m.reply("Masukkan judul!");return m.reply(m.text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g,"").trim().replace(/\s+/g,"-"));
}

export { pluginConfig as config, handler };
