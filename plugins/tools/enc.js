/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'

const obfuscateJs = ItadoriRuntime.obfuscateJs;

const pluginConfig = {
    name: "enc",
    alias: [],
    category: "tools",
    description: "enc <code>",
    usage: ".enc <code>",
    example: ".enc <code>",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { sock, text, reply }) {
      if (!text) return reply('Masukkan kode JavaScript yang ingin di-obfuscate')

      try {
          const code = await obfuscateJs(text)

          await sock.sendMessage(m.chat, {
              document: Buffer.from(code),
              fileName: `obfuscated-${Date.now()}.js`,
              mimetype: 'application/javascript'
          }, { quoted: m })
      } catch (e) {
          error('[plugin error]', e?.message || String(e).slice(0, 200))
          reply(e.friendly ? e.message : 'Gagal meng-obfuscate kode')
      }
  }

export { pluginConfig as config, handler }
