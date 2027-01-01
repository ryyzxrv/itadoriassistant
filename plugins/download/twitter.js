/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { ItadoriRuntime } from '../../src/lib/system/bridge.js'
import { aiodl } from '../../src/scraper/aio.js'

const pluginConfig = {
    name: "twitter",
    alias: [],
    category: "download",
    description: "twitter",
    usage: ".twitter",
    example: ".twitter",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

async function fetchVideoBuffer(url, referer) {
    const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: referer },
        signal: AbortSignal.timeout(30000)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const buffer = Buffer.from(await response.arrayBuffer())
    if (!buffer.length) throw new Error('File video kosong')
    return buffer
}


  async function handler(m, { conn, text, usedPrefix, command }) {
      try {
          if (!text) {
              return m.reply(`*Contoh: ${usedPrefix + command} https://x.com/...*`);
          }

          await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

          const body = new URLSearchParams({
              q: text,
              lang: 'id',
              cftoken: ''
          });

          const res = await fetch('https://savetwitter.net/api/ajaxSearch', {
              method: 'POST',
              headers: {
                  'User-Agent': 'Mozilla/5.0',
                  'Content-Type': 'application/x-www-form-urlencoded',
                  'X-Requested-With': 'XMLHttpRequest',
                  'Origin': 'https://savetwitter.net',
                  'Referer': 'https://savetwitter.net/id3'
              },
              body
          });

          const json = await res.json();
          const html = json?.data;

          if (!html) {
              return m.reply('*Gagal mengambil data video 🍂*');
          }

          const title = html.match(/<h3>(.*?)<\/h3>/)?.[1]?.trim() || 'Twitter Video';
          const duration = html.match(/<p>(\d+:\d+)<\/p>/)?.[1] || '-';
          const thumbnail = html.match(/<img src="([^"]+)"/)?.[1];

          const mp4 = [...html.matchAll(/href="(https:\/\/dl\.snapcdn\.app\/get\?token=[^"]+)".*?MP4\s*\(([^)]+)\)/g)]
              .map(v => ({
                  quality: v[2],
                  url: v[1]
              }));

          if (!mp4.length) {
              return m.reply('*Video tidak ditemukan 🍂*');
          }

          const best = mp4[0];

          let caption = `*🐦 Twitter Downloader*\n\n`;
          caption += `*📌 Judul:* ${title}\n`;
          caption += `*⏱️ Durasi:* ${duration}\n`;
          let videoBuffer = null
          let selectedQuality = best.quality
          let primaryError = null

          for (const candidate of mp4) {
              try {
                  videoBuffer = await fetchVideoBuffer(candidate.url, 'https://savetwitter.net/')
                  selectedQuality = candidate.quality
                  break
              } catch (error) {
                  primaryError = error
              }
          }

          if (!videoBuffer) {
              try {
                  const fallback = await aiodl(text)
                  const fallbackVideo = fallback?.media?.find(item => item.type === 'video' && item.url)
                  if (!fallbackVideo) throw new Error('Video cadangan tidak tersedia')
                  videoBuffer = await fetchVideoBuffer(fallbackVideo.url, 'https://savefbs.com/')
                  selectedQuality = fallbackVideo.quality || 'Cadangan'
              } catch {
                  const reason = primaryError?.message || 'semua tautan video gagal'
                  throw new Error(`Video gagal diunduh dari penyedia utama (${reason}) maupun cadangan. Coba lagi nanti.`)
              }
          }
          caption += `*🎞️ Kualitas:* ${selectedQuality}\n`;

          let thumb
          try {
              if (thumbnail) {
                  const tres = await fetch(thumbnail)
                  if (tres.ok) thumb = Buffer.from(await tres.arrayBuffer())
              }
          } catch {}

          const content = { video: videoBuffer, mimetype: 'video/mp4', caption }
          if (thumb) content.jpegThumbnail = thumb

          await conn.sendMessage(m.chat, content, { quoted: m });
      } catch (e) {
          await m.reply(`*Terjadi kesalahan saat memproses video 🍂*\n\n${e.message}`);
      } finally {
          await conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
      }
  };

export { pluginConfig as config, handler }
