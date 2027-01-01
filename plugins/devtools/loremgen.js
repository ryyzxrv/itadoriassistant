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
  name: "loremgen",
  alias: [],
  category: "devtools",
  description: 'Generate teks placeholder Lorem Ipsum',
  usage: '.loremgen <input>',
  example: '.loremgen <input>',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const n=Math.min(5,Math.max(1,parseInt(m.text,10)||1));const p="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";return m.reply(Array(n).fill(p).join("\n\n"));
}

export { pluginConfig as config, handler };
