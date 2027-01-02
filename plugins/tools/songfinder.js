/**
 *  songfinder — Geto Deluxe Edition
 * ------------------------------------------------------------------
 * Type     : Plugin ESM (NON rich-html — reply teks biasa)
 * Asli by  : Hilman (https://whatsapp.com/channel/0029VbAYjQgKrWQulDTYcg2K)
 * API      : https://audd.io
 * Adaptasi : disesuaikan dengan konvensi plugin Geto Deluxe
 *            (pluginConfig + handler(m, { sock }) + export { config, handler }),
 *            download media pakai multi-fallback biar jalan di framework apa pun:
 *              1) q.download() / m.download()   (framework punya helper)
 *              2) conn.downloadM / conn.downloadMediaMessage (helper di conn)
 *              3) baileys downloadMediaMessage (import dinamis)
 */

// Token audd.io. 'test' = token demo (dibatasi jumlah request per menit).
// Ganti dengan token asli (daftar gratis di https://audd.io) kalau kena limit.
const AUDD_TOKEN = 'test';

const pluginConfig = {
  name: 'songfinder',
  alias: ['songfinder-whatmusic', 'laguapa', 'deteksong'],
  category: 'tools',
  description: 'Deteksi judul lagu dari audio/video yang dikirim atau di-reply',
  usage: '.songfinder (kirim/reply audio/video)',
  example: '.songfinder',
  cooldown: 10,
  isEnabled: true
};

/* ---------- helper media (aman untuk semua bentuk framework) ---------- */

// Telusuri objek pesan WA asli sampai nemu node media (audioMessage/videoMessage/...) yang punya mimetype audio/video
function findMediaNode(root, depth = 0) {
  if (!root || typeof root !== 'object' || depth > 4) return null;
  for (const k of Object.keys(root)) {
    const v = root[k];
    if (k.endsWith('Message') && v && typeof v === 'object' && typeof v.mimetype === 'string'
        && /audio|video/i.test(v.mimetype)) return v;
    const hit = findMediaNode(v, depth + 1);
    if (hit) return hit;
  }
  return null;
}

// Deteksi mimetype dari segala bentuk wrapper m (framework style / baileys raw)
function detectMime(m) {
  const q = m?.quoted || m;
  const direct = [q?.mimetype, q?.msg?.mimetype, q?.message?.mimetype, m?.mimetype]
    .find((x) => /audio|video/i.test(String(x || '')));
  if (direct) return direct;
  for (const host of [q?.msg, q?.message, m?.msg, m?.message, q]) {
    const node = findMediaNode(host);
    if (node?.mimetype) return node.mimetype;
  }
  return '';
}

// Ambil pesan WA mentah ({key, message}) untuk downloadMediaMessage baileys
function pickRawMessage(m) {
  const q = m?.quoted || m;
  const hasMediaKey = (o) => o && typeof o === 'object'
    && o.message && typeof o.message === 'object'
    && Object.keys(o.message).some((k) => k.endsWith('Message'));
  if (hasMediaKey(q)) return { key: q.key, message: q.message };
  if (q?.msg && typeof q.msg === 'object'
      && Object.keys(q.msg).some((k) => k.endsWith('Message'))) {
    return { key: q.key || m.key, message: q.msg };
  }
  return q;
}

// Import dinamis baileys (nama paket beda-beda antar build bot)
let _bdl;
async function getBaileysDownloader() {
  if (_bdl !== undefined) return _bdl;
  for (const spec of ['@rexxhayanasidev/elaina-baileys', 'baileys', '@adiwajshing/baileys']) {
    try {
      const mod = await import(spec);
      if (mod?.downloadMediaMessage) { _bdl = mod.downloadMediaMessage; return _bdl; }
    } catch { /* coba paket berikutnya */ }
  }
  _bdl = null;
  return _bdl;
}

// Unduh media dengan 3 lapis fallback
async function downloadMedia(m, conn) {
  const q = m?.quoted || m;

  // 1) framework: q.download() / m.download()
  if (typeof q?.download === 'function') {
    const b = await q.download();
    if (b) return b;
  }
  if (typeof m?.download === 'function') {
    const b = await m.download();
    if (b) return b;
  }

  const raw = pickRawMessage(m);

  // 2) helper di conn
  if (typeof conn?.downloadM === 'function') {
    const b = await conn.downloadM(raw, 'buffer');
    if (b) return b;
  }
  if (typeof conn?.downloadMediaMessage === 'function') {
    const b = await conn.downloadMediaMessage(raw);
    if (b) return b;
  }

  // 3) baileys langsung
  const dl = await getBaileysDownloader();
  if (dl) {
    return await dl(raw, 'buffer', {}, {
      reuploadRequest: typeof conn?.updateMediaMessage === 'function'
        ? conn.updateMediaMessage.bind(conn)
        : undefined
    });
  }

  throw new Error('Bot tidak menyediakan cara unduh media (download)');
}

/* ---------- deteksi lagu (audd.io) ---------- */

export async function identifyAudio(buffer) {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: 'audio/mpeg' }), 'sample.mp3');
  form.append('api_token', AUDD_TOKEN);
  form.append('return', 'spotify,apple_music');

  const res = await fetch('https://api.audd.io/', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(45000)
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json();

  if (data.status !== 'success' || !data.result) return null;
  return data.result;
}

/* ---------- handler ---------- */

async function handler(m, { sock }) {
  const conn = sock || m.conn;

  const mime = detectMime(m);
  if (!/audio|video/.test(mime)) {
    return m.reply(`Kirim atau reply audio/video dengan perintah *${m.prefix || '.'}${pluginConfig.name}*`);
  }

  try {
    m.react?.('🎵');
    m.reply('🔍 Mendeteksi musik...');
    const media = await downloadMedia(m, conn);
    const track = await identifyAudio(media);

    if (!track) return m.reply('❌ Lagu tidak ditemukan / tidak terdeteksi.')

    const apple = track.apple_music?.url || track.apple_music?.external_urls?.apple_music || '';
    const spotify = track.spotify?.external_urls?.spotify || '';
    const txt = `— *SONG IDENTIFIED* —\n\n` +
      `🎵 *Judul:* ${track.title || track.spotify?.name || track.apple_music?.name || '-'}\n` +
      `👤 *Artis:* ${track.artist || track.spotify?.artist || track.apple_music?.artist || '-'}\n` +
      `💿 *Album:* ${track.album || track.spotify?.album || '-'}\n` +
      `📅 *Rilis:* ${track.release_date || track.spotify?.release_date || '-'}\n` +
      (spotify ? `\n🟢 Spotify: ${spotify}` : '') +
      (apple ? `\n🍎 Apple Music: ${apple}` : '');

    await m.reply(txt.trim());
  } catch (error) {
    m.reply(`❌ Error: ${error.message}`);
  }
}

export { pluginConfig as config, handler };
