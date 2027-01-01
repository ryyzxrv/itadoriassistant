/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { executeRpAction } from "../../src/lib/features/Itadori-roleplay.js";

const pluginConfig = {
  name: "poke",
  alias: ['colek'],
  category: "roleplay",
  description: "Aksi roleplay colek dengan animasi anime",
  usage: ".poke @user",
  example: ".poke @user",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 4, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await executeRpAction(m, sock, {
    action: "poke",
    emoji: "👉",
    label: "Colek",
    needTarget: true,
    affectionDelta: 4,
    templateTarget: '{sender} mencolek pipi {target} dengan jahil! 👉✨',
    templateSelf: '{sender} mencolek angin.',
  });
}

export { pluginConfig as config, handler };
