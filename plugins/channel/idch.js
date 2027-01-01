/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const pluginConfig = {
    name: "idch",
    alias: [],
    category: "channel",
    description: "idch <link channel>",
    usage: ".idch <link channel>",
    example: ".idch <link channel>",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

  async function handler(m, { sock, text, prefix, reply, example }) {
      const url = String(text || '').trim().split(/\s+/)[0]
      if (!url) return example('https://whatsapp.com/channel/0029VaXXXXXXXXXX')
      const code = url.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)?.[1]
      if (!code) return reply('⚠️ Link tautan tidak valid!')

      try {
          const res = await sock.newsletterMetadata('invite', code)
          if (!res?.id) return reply('Tidak dapat menemukan ID channel dari link tersebut.')
          const channelId = res.id

          let channelName = res.thread_metadata?.name?.text || res.name?.text || ''
          if (!channelName) {
              try {
                  const { data } = await axios.get(`https://whatsapp.com/channel/${code}`, { headers: { 'User-Agent': UA }, timeout: 15000 })
                  const t = String(data).match(/<title>(.*?)<\/title>/i)?.[1]
                  if (t) channelName = t.replace(/<\/?[^>]+(>|$)/g, '').split('|')[0].trim()
              } catch {}
          }
          channelName ||= 'WhatsApp Channel'

          const teks = `*• Nama Channel:* ${channelName}\n*• Channel ID:* ${channelId}`
          try {
              return await sock.sendMessage(m.chat, { text: `${teks}\n\n📋 Salin ID Channel: ${channelId}\n\n_${global.namebot || 'Itadori Assistant MD'}_` }, { quoted: m })
          } catch {
              return reply(teks)
          }
      } catch (err) {
          console.error('❌ idch Error:', err)
          return reply('Terjadi kesalahan saat mengambil ID channel!')
      }
  }

export { pluginConfig as config, handler }
