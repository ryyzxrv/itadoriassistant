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
  name: "fx_nightcore",
  alias: [],
  category: "audiofx",
  description: 'Efek audio Nightcore cepat & nyaring',
  usage: '.fx_nightcore (reply audio)',
  example: '.fx_nightcore (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'asetrate=44100*1.25,aresample=44100,atempo=1.02', 'Efek audio Nightcore cepat & nyaring');
}

export { pluginConfig as config, handler };
