/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { runAudioEffect } from "../../src/lib/features/Itadori-audiofx.js";
const pluginConfig = {
  name: "fx_normalize",
  alias: [],
  category: "audiofx",
  description: 'Ratakan dan jernihkan volume audio',
  usage: '.fx_normalize (reply audio)',
  example: '.fx_normalize (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'loudnorm=I=-16:TP=-1.5:LRA=11', 'Ratakan dan jernihkan volume audio');
}

export { pluginConfig as config, handler };
