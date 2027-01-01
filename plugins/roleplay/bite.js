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
  name: "bite",
  alias: ['gigit'],
  category: "roleplay",
  description: "Aksi roleplay gigit dengan animasi anime",
  usage: ".bite @user",
  example: ".bite @user",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 4, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await executeRpAction(m, sock, {
    action: "bite",
    emoji: "🦷",
    label: "Gigit",
    needTarget: true,
    affectionDelta: 3,
    templateTarget: '{sender} menggigit gemas lengan {target}! *Chomp!* 🦷',
    templateSelf: '{sender} menggigit jarinya sendiri.',
  });
}

export { pluginConfig as config, handler };
