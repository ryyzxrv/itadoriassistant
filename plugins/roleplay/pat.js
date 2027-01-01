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
  name: "pat",
  alias: ['elus'],
  category: "roleplay",
  description: "Aksi roleplay elus kepala dengan animasi anime",
  usage: ".pat @user",
  example: ".pat @user",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 4, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await executeRpAction(m, sock, {
    action: "pat",
    emoji: "🥰",
    label: "Elus Kepala",
    needTarget: true,
    affectionDelta: 6,
    templateTarget: '{sender} mengelus lembut kepala {target}. Good job! 🥰',
    templateSelf: '{sender} menepuk kepalanya sendiri.',
  });
}

export { pluginConfig as config, handler };
