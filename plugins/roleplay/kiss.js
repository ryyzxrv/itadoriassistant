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
  name: "kiss",
  alias: ['cium'],
  category: "roleplay",
  description: "Aksi roleplay cium dengan animasi anime",
  usage: ".kiss @user",
  example: ".kiss @user",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 4, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await executeRpAction(m, sock, {
    action: "kiss",
    emoji: "💋",
    label: "Cium",
    needTarget: true,
    affectionDelta: 10,
    templateTarget: '{sender} memberikan kecupan manis kepada {target}! 💋',
    templateSelf: '{sender} mengirim flying kiss ke udara!',
  });
}

export { pluginConfig as config, handler };
