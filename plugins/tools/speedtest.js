/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'
import { exec } from 'child_process'

const pluginConfig = {
    name: "speedtest",
    alias: [],
    category: "tools",
    description: "speedtest",
    usage: ".speedtest",
    example: ".speedtest",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

const util = (__m => __m.default ?? __m)((await import('util')))

  const execPromise = util.promisify(exec);

  async function handler(m, { sock, reply }) {
      await reply('⚡ Running speedtest, ᴍᴏʜᴏɴ ᴛᴜɴɢɢᴜ...');
      try {
          const { stdout, stderr } = await execPromise('speedtest-cli --simple');
          if (stdout) {
              await sock.sendMessage(m.chat, { text: `🚀 *🚀 *ʜᴀsɪʟ sᴘᴇᴇᴅᴛᴇsᴛ:**\n\n${stdout.trim()}` }, { quoted: m });
          } else if (stderr) {
              await sock.sendMessage(m.chat, { text: `⚠️ *Speedtest Error:*\n${stderr}` }, { quoted: m });
          }
      } catch (err) {
          await sock.sendMessage(m.chat, { text: `❌ *Error executing speedtest:*\n${err.message}` }, { quoted: m });
      }
  };

export { pluginConfig as config, handler }
