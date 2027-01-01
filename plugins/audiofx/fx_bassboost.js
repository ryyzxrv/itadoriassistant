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
  name: "fx_bassboost",
  alias: [],
  category: "audiofx",
  description: 'Efek audio Bass Boost mantap',
  usage: '.fx_bassboost (reply audio)',
  example: '.fx_bassboost (reply audio)',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  await runAudioEffect(m, sock, 'equalizer=f=94:width_type=o:width=2:g=18', 'Efek audio Bass Boost mantap');
}

export { pluginConfig as config, handler };
