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
    name: "weather",
    alias: [],
    category: "rpg",
    description: "weather",
    usage: ".weather",
    example: ".weather",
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

      const { reply } = A
      const cuaca = ['cerah', 'hujan', 'badai', 'berkabut']
                const now = cuaca[Math.floor(Math.random() * cuaca.length)]
                global.rpgWeather = now
                reply(`🌦️ Cuaca hari ini: *${now.toUpperCase()}*`)
}

export { pluginConfig as config, handler }
