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
    name: "crypto-watchlist",
    alias: ["cryptowatchlist"],
    category: "rpg",
    description: "crypto-watchlist",
    usage: ".crypto-watchlist",
    example: ".crypto-watchlist",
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
  return await cryptoRun(A, 'watchlist')
}

export { pluginConfig as config, handler }
