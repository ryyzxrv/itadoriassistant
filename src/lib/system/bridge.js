/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
/**
 * ╭──────────────────────────────────────────────❖
 * │ ✦ Itadori Assistant — System Bridge
 * │ ✦ Location   : src/lib/system/bridge.js
 * │ ✦ Architect  : Rayven
 * ╰──────────────────────────────────────────────❖
 */
import _ItadoriConfig from '../../../config.js'
import { ItadoriEngine } from './Itadori-engine.js'
import { ItadoriRpgKernel } from './rpg-kernel.js'
import { ItadoriGuildKernel } from './social-kernel.js'
import { ItadoriMediaKernel } from './media-scraper.js'

export const ItadoriRuntime = Object.assign(
  { config: _ItadoriConfig },
  ItadoriEngine,
  ItadoriRpgKernel,
  ItadoriGuildKernel,
  ItadoriMediaKernel
)

export const bridge = ItadoriRuntime

export {
  _ItadoriConfig,
  ItadoriEngine,
  ItadoriRpgKernel,
  ItadoriGuildKernel,
  ItadoriMediaKernel
}

export default ItadoriRuntime
