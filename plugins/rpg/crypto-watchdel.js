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
    name: "crypto-watchdel",
    alias: ["cryptowatchdel"],
    category: "rpg",
    description: "crypto-watchdel",
    usage: ".crypto-watchdel",
    example: ".crypto-watchdel",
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
  return await cryptoRun(A, 'watchdel')
}

export { pluginConfig as config, handler }
