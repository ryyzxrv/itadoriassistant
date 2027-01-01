/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const handleApiTool = ItadoriRuntime.handleApiTool;

const pluginConfig = {
    name: "readqr",
    alias: [],
    category: "tools",
    description: "readqr",
    usage: ".readqr",
    example: ".readqr",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  const spec = {
      name: 'readqr', title: 'Baca QR Code', path: 'tools/readqr', kind: 'text', image: ['url'], fields: [] }

  let handler = (m, ctx) => handleApiTool(spec, m, ctx)

export { pluginConfig as config, handler }
