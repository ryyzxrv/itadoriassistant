/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const pluginConfig = {
    name: "mutate",
    alias: [],
    category: "rpg",
    description: "mutate",
    usage: ".mutate",
    example: ".mutate",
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

      const { initRpgUser, sender, pushname, rpgDb, saveRpg, reply } = A
      initRpgUser(sender, pushname)
                let skill = ['firewave', 'windblast', 'darkspike']
                let acak = skill[Math.floor(Math.random() * skill.length)]
                rpgDb[sender].skill = acak
                saveRpg()
                reply(`🧬 Skillmu berubah menjadi *${acak}*`)
}

export { pluginConfig as config, handler }
