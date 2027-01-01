/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const questRun = ItadoriRuntime.questRun;

const pluginConfig = {
    name: "claimquest",
    alias: [],
    category: "rpg",
    description: "Klaim hadiah quest harian",
    usage: ".claimquest",
    example: ".claimquest",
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

      return questRun(A)
}

export { pluginConfig as config, handler }
