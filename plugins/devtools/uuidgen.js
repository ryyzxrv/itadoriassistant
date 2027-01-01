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
  name: "uuidgen",
  alias: [],
  category: "devtools",
  description: 'Generate UUID v4 acak',
  usage: '.uuidgen <input>',
  example: '.uuidgen <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const n=Math.min(10,Math.max(1,parseInt(m.text,10)||1));return m.reply(Array.from({length:n},()=>crypto.randomUUID()).join("\n"));
}

export { pluginConfig as config, handler };
