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
  name: "fx_echo",
  alias: [],
  category: "audiofx",
  description: 'Efek pantulan suara Echo',
  usage: '.fx_echo (reply audio)',
  example: '.fx_echo (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'aecho=0.8:0.88:180:0.45', 'Efek pantulan suara Echo');
}

export { pluginConfig as config, handler };
