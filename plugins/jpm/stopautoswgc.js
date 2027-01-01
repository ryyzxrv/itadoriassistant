/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const jpmStopJob = ItadoriRuntime.jpmStopJob;

const pluginConfig = {
    name: "stopautoswgc",
    alias: [],
    category: "jpm",
    description: "Fitur jpm stopautoswgc",
    usage: ".stopautoswgc",
    example: ".stopautoswgc",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { reply }) {
      if (!jpmStopJob('autoSwgc')) return reply('❌ Auto SWGC tidak sedang berjalan.')
      return reply('*▢ AUTO SWGC*\n• Status : Dihentikan')
  }

export { pluginConfig as config, handler }
