/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const cryptoRun = ItadoriRuntime.cryptoRun;

const pluginConfig = {
    name: "crypto-portfolio",
    alias: ["cryptoportfolio"],
    category: "rpg",
    description: "crypto-portfolio",
    usage: ".crypto-portfolio",
    example: ".crypto-portfolio",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isRegistered: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, A) {
  return await cryptoRun(A, 'portfolio')
}

export { pluginConfig as config, handler }
