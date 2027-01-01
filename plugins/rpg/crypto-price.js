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
    name: "crypto-price",
    alias: ["cryptoprice"],
    category: "rpg",
    description: "crypto-price",
    usage: ".crypto-price",
    example: ".crypto-price",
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
  return await cryptoRun(A, 'price')
}

export { pluginConfig as config, handler }
