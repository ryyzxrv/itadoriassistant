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
    name: "tes",
    alias: [],
    category: "tools",
    description: "Fitur tools tes",
    usage: ".tes",
    example: ".tes",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { sock, usedPrefix, command }) {
    await m.reply(`${global.namebot} aktif! [${usedPrefix}${command}]`)
  }

  handler.botadmin = false

export { pluginConfig as config, handler }
