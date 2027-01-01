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
  name: "fx_radio",
  alias: [],
  category: "audiofx",
  description: 'Efek suara radio jadul',
  usage: '.fx_radio (reply audio)',
  example: '.fx_radio (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'highpass=f=300,lowpass=f=3000,acrusher=bits=8:mode=log', 'Efek suara radio jadul');
}

export { pluginConfig as config, handler };
