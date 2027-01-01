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
  name: "fx_slowed",
  alias: [],
  category: "audiofx",
  description: 'Efek audio Slowed Reverb santai',
  usage: '.fx_slowed (reply audio)',
  example: '.fx_slowed (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'asetrate=44100*0.85,aresample=44100,aecho=0.8:0.88:60:0.4', 'Efek audio Slowed Reverb santai');
}

export { pluginConfig as config, handler };
