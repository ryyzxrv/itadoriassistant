import fs from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import sharp from 'sharp'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'

const execFileAsync = promisify(execFile)
const FFMPEG_BIN = ffmpegInstaller?.path || 'ffmpeg'
const FFPROBE_BIN = 'ffprobe'

const EFFECTS = {
  burikvid: 'burikvid',
  burik: 'burikvid',
  jelekin: 'burikvid',
  lowquality: 'burikvid',
  gepeng: 'gepeng',
  geoghast: 'gepeng',
  peng: 'gepeng',
  lonjong: 'lonjong',
  stretch: 'lonjong',
  melar: 'lonjong',
  tojadul: 'tojadul',
  jadul: 'tojadul',
  burikjadul: 'tojadul',
  oldvhs: 'tojadul',
  vintage: 'tojadul',
}

const MAX_IMAGE_BYTES = 12 * 1024 * 1024
const MAX_IMAGE_PIXELS = 20_000_000
const MAX_OUTPUT_PIXELS = 40_000_000
const MAX_IMAGE_DIMENSION = 8192
const MAX_OUTPUT_BYTES = 20 * 1024 * 1024
const MAX_VIDEO_BYTES = 50 * 1024 * 1024
const MAX_VIDEO_SECONDS = 60
const FFMPEG_TIMEOUT = 8 * 60 * 1000
const TEMP_ROOT = path.join(process.cwd(), 'temp')

export const config = {
  name: Object.keys(EFFECTS),
  alias: [],
  category: 'tools',
  description: 'Efek lokal untuk gambar dan video',
  usage: '.gepeng / .lonjong / .tojadul / .burikvid',
  example: '.gepeng (reply gambar)',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 6,
  energi: 1,
  isEnabled: true,
}

function getMime(target) {
  const type = target?.type || target?.mtype
  return String(
    target?.mimetype ||
    target?.msg?.mimetype ||
    target?.message?.[type]?.mimetype ||
    target?.message?.imageMessage?.mimetype ||
    target?.message?.videoMessage?.mimetype ||
    (target?.isImage || type === 'imageMessage' ? 'image/jpeg' : '') ||
    (target?.isVideo || type === 'videoMessage' ? 'video/mp4' : ''),
  ).split(';')[0].trim().toLowerCase()
}

function isImage(target) {
  const mime = getMime(target)
  return Boolean(target && mime.startsWith('image/') && !mime.includes('svg'))
}

function isVideo(target) {
  return Boolean(target && getMime(target).startsWith('video/'))
}

function getDeclaredSize(target) {
  const type = target?.type || target?.mtype
  const raw = target?.fileLength ?? target?.msg?.fileLength ??
    target?.message?.[type]?.fileLength ?? 0
  const size = Number(raw?.toString?.() ?? raw)
  return Number.isFinite(size) ? size : 0
}

function findTarget(m, kind) {
  return [m.quoted, m].find(kind === 'image' ? isImage : isVideo) || null
}

async function downloadMedia(target, m, sock) {
  let buffer
  if (typeof target?.download === 'function') {
    buffer = await target.download()
  } else if (target === m && typeof m.download === 'function') {
    buffer = await m.download()
  } else if (typeof sock?.downloadMediaMessage === 'function') {
    buffer = await sock.downloadMediaMessage(target)
  }
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new Error('Gagal mengunduh media. Coba kirim atau reply ulang.')
  }
  return buffer
}

function orientedDimensions(metadata) {
  const swapsDimensions = [5, 6, 7, 8].includes(metadata.orientation)
  return {
    width: swapsDimensions ? metadata.height : metadata.width,
    height: swapsDimensions ? metadata.width : metadata.height,
  }
}

async function getImageBuffer(target, m, sock) {
  if (!target || !isImage(target)) throw new Error('Kirim atau reply gambar terlebih dahulu.')
  if (getDeclaredSize(target) > MAX_IMAGE_BYTES) {
    throw new Error('Ukuran gambar maksimal 12 MB.')
  }
  const buffer = await downloadMedia(target, m, sock)
  if (buffer.length > MAX_IMAGE_BYTES) throw new Error('Ukuran gambar maksimal 12 MB.')
  return buffer
}

async function transformImage(buffer, effect) {
  const metadata = await sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS }).metadata()
  if (!metadata.width || !metadata.height || !metadata.format) {
    throw new Error('File tidak terbaca sebagai gambar yang didukung.')
  }
  if (!['jpeg', 'png', 'webp', 'gif'].includes(metadata.format)) {
    throw new Error('Format gambar harus JPEG, PNG, WebP, atau GIF.')
  }
  const { width, height } = orientedDimensions(metadata)
  if (
    width > MAX_IMAGE_DIMENSION ||
    height > MAX_IMAGE_DIMENSION ||
    width * height > MAX_IMAGE_PIXELS
  ) {
    throw new Error('Resolusi gambar terlalu besar untuk diproses.')
  }

  let output
  if (effect === 'gepeng' || effect === 'lonjong') {
    const newHeight = effect === 'gepeng'
      ? Math.max(1, Math.floor(height / 2))
      : height * 2
    if (width * newHeight > MAX_OUTPUT_PIXELS || newHeight > MAX_IMAGE_DIMENSION * 2) {
      throw new Error('Hasil gambar akan terlalu besar untuk diproses.')
    }
    output = await sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS })
      .rotate()
      .resize(width, newHeight, { fit: 'fill' })
      .png({ compressionLevel: 8 })
      .toBuffer()
  } else {
    const scale = 180 / Math.min(width, height)
    const smallWidth = Math.max(1, Math.round(width * scale))
    const smallHeight = Math.max(1, Math.round(height * scale))
    const pixelated = await sharp(buffer, { limitInputPixels: MAX_IMAGE_PIXELS })
      .rotate()
      .resize(smallWidth, smallHeight, { fit: 'fill', kernel: 'lanczos3' })
      .resize(width, height, { fit: 'fill', kernel: 'nearest' })
      .png()
      .toBuffer()
    const blurred = await sharp(pixelated, { limitInputPixels: MAX_IMAGE_PIXELS })
      .blur(10)
      .png()
      .toBuffer()
    output = await sharp(pixelated, { limitInputPixels: MAX_IMAGE_PIXELS })
      .composite([{ input: blurred, blend: 'over', opacity: 0.75 }])
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 60 })
      .toBuffer()
  }

  if (!output.length || output.length > MAX_OUTPUT_BYTES) {
    throw new Error('Ukuran hasil gambar terlalu besar.')
  }
  return output
}

function parseVideoLevel(args) {
  const list = [...(Array.isArray(args) ? args : [])]
  const last = String(list.at(-1) || '')
  const asDocument = /^--?(doc|dokumen|dok)$/i.test(last)
  if (asDocument) list.pop()

  const value = String(list[0] || 'sedang').toLowerCase()
  const presets = {
    ringan: { downscale: 360, crf: 28 },
    sedang: { downscale: 240, crf: 35 },
    parah: { downscale: 144, crf: 40 },
  }
  if (presets[value]) return { ...presets[value], label: value, asDocument }
  if (/^\d+$/.test(value)) {
    const downscale = Number(value)
    if (downscale < 32 || downscale > 2048) {
      throw new Error('Resolusi khusus harus antara 32 dan 2048.')
    }
    return { downscale, crf: 35, label: String(downscale), asDocument }
  }
  if (/^\d+\s*[xX]\s*\d+$/.test(value)) {
    throw new Error('Gunakan satu angka resolusi saja, misalnya `.burikvid 240`.')
  }
  return { ...presets.sedang, label: 'sedang', asDocument }
}

async function probeVideo(filePath) {
  const { stdout } = await execFileAsync(FFPROBE_BIN, [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,duration:format=duration',
    '-of', 'json',
    filePath,
  ], { maxBuffer: 2 * 1024 * 1024, timeout: 60_000 })
  const data = JSON.parse(stdout || '{}')
  const stream = (data.streams || []).find(item => item.width && item.height)
  const duration = Number(data.format?.duration) || Number(stream?.duration) || 0
  if (!stream) throw new Error('Video tidak terbaca atau tidak memiliki stream video.')
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('Durasi video tidak dapat dipastikan.')
  }
  const width = Number(stream.width)
  const height = Number(stream.height)
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 2 ||
    height < 2 ||
    width > MAX_IMAGE_DIMENSION ||
    height > MAX_IMAGE_DIMENSION ||
    width * height > MAX_OUTPUT_PIXELS
  ) {
    throw new Error('Resolusi video terlalu besar untuk diproses.')
  }
  return { width, height, duration }
}

async function degradeVideo(inputPath, outputPath, meta, level) {
  if (level.downscale >= Math.min(meta.width, meta.height)) {
    throw new Error(`Resolusi target harus lebih kecil dari sisi terpendek video (${Math.min(meta.width, meta.height)} px).`)
  }
  const evenWidth = Math.max(2, Math.floor(meta.width / 2) * 2)
  const evenHeight = Math.max(2, Math.floor(meta.height / 2) * 2)
  const filter =
    `scale=-2:${level.downscale}:flags=neighbor,` +
    `scale=${evenWidth}:${evenHeight}:flags=neighbor`
  await execFileAsync(FFMPEG_BIN, [
    '-y', '-hide_banner', '-nostdin', '-loglevel', 'error',
    '-i', inputPath,
    '-map', '0:v:0', '-map', '0:a?',
    '-vf', filter,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(level.crf),
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart',
    outputPath,
  ], { maxBuffer: 10 * 1024 * 1024, timeout: FFMPEG_TIMEOUT })
}

async function handleVideo(m, client, args) {
  const target = findTarget(m, 'video')
  if (!target) {
    return m.reply(
      `Kirim atau reply video dengan \`${m.prefix || '.'}burikvid\`.\n` +
      `Level: \`ringan\`, \`sedang\`, \`parah\`, atau satu angka resolusi.\n` +
      `Tambahkan \`--doc\` di akhir untuk mengirim sebagai dokumen.`,
    )
  }

  let level
  try {
    level = parseVideoLevel(args)
  } catch (error) {
    return m.reply(`❌ ${error.message}`)
  }

  if (getDeclaredSize(target) > MAX_VIDEO_BYTES) {
    return m.reply('❌ Ukuran video maksimal 50 MB.')
  }

  let tempDir
  try {
    await m.react?.('⏳')
    const buffer = await downloadMedia(target, m, client)
    if (buffer.length > MAX_VIDEO_BYTES) throw new Error('Ukuran video maksimal 50 MB.')
    await fs.mkdir(TEMP_ROOT, { recursive: true })
    tempDir = await fs.mkdtemp(path.join(TEMP_ROOT, 'media-effects-'))
    const inputPath = path.join(tempDir, 'input')
    const outputPath = path.join(tempDir, 'output.mp4')
    await fs.writeFile(inputPath, buffer)
    const meta = await probeVideo(inputPath)
    if (meta.duration > MAX_VIDEO_SECONDS) {
      throw new Error(`Durasi video maksimal ${MAX_VIDEO_SECONDS} detik.`)
    }
    await degradeVideo(inputPath, outputPath, meta, level)
    const outputStat = await fs.stat(outputPath)
    if (!outputStat.size || outputStat.size > MAX_VIDEO_BYTES) {
      throw new Error('Ukuran hasil video tidak valid atau terlalu besar.')
    }
    const output = await fs.readFile(outputPath)
    const caption = `🎞️ Video dibuat lebih burik (${level.label})`
    if (level.asDocument) {
      await client.sendMessage(m.chat, {
        document: output,
        mimetype: 'video/mp4',
        fileName: `burikvid_${level.label}.mp4`,
        caption,
      }, { quoted: m })
    } else {
      await client.sendMessage(m.chat, {
        video: output,
        mimetype: 'video/mp4',
        caption,
      }, { quoted: m })
    }
    await m.react?.('✅')
  } catch (error) {
    console.error('[mediaeffects:burikvid]', error)
    await m.react?.('❌')
    const message = error?.code === 'ENOENT'
      ? 'ffmpeg atau ffprobe belum tersedia di server.'
      : error.message
    return m.reply(`❌ Gagal memproses video: ${message}`)
  } finally {
    if (tempDir) {
      try {
        await fs.rm(tempDir, { recursive: true, force: true })
      } catch (error) {
        console.error("[mediaeffects:cleanup] Failed to remove temporary files", error)
      }
    }
  }
}

export async function handler(m, { sock, conn, args = [], command = m.command }) {
  const client = sock || conn
  const effect = EFFECTS[String(command || '').toLowerCase()]
  if (!effect) return
  if (effect === 'burikvid') return handleVideo(m, client, args)

  const target = findTarget(m, 'image')
  if (!target) {
    return m.reply(`Kirim atau reply gambar dengan \`${m.prefix || '.'}${command}\`.`)
  }

  try {
    await m.react?.('⏳')
    const buffer = await getImageBuffer(target, m, client)
    const output = await transformImage(buffer, effect)
    await client.sendMessage(m.chat, {
      image: output,
      caption: effect === 'gepeng'
        ? '🖼️ Gambar berhasil dibuat gepeng.'
        : effect === 'lonjong'
          ? '🖼️ Gambar berhasil dibuat lonjong.'
          : '🖼️ Efek foto jadul berhasil diterapkan.',
    }, { quoted: m })
    await m.react?.('✅')
  } catch (error) {
    console.error(`[mediaeffects:${effect}]`, error)
    await m.react?.('❌')
    return m.reply(`❌ Gagal memproses gambar: ${error.message}`)
  }
}
