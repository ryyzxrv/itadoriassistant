/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import * as baileys from "@rexxhayanasidev/elaina-baileys";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import sharp from "sharp";
import config from "../../config.js";
import { extractUrlFromMessage, fetchAudioFromUrl, fetchVideoFromUrl } from "../../src/lib/features/url-audio-fetcher.js";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import fsSync from "node:fs";
import { ensureAudioStickerProtoPatched } from "../../src/lib/core/audio-sticker-proto.js";
import { rememberAudioSticker } from "../../src/lib/core/audio-sticker-registry.js";
const FFMPEG_BIN =
  (ffmpegStatic && fsSync.existsSync(ffmpegStatic) ? ffmpegStatic : null) ||
  ffmpegInstaller?.path ||
  "ffmpeg";

const {
  prepareWAMessageMedia,
  proto,
  downloadMediaMessage,
  downloadContentFromMessage,
} = baileys;

const pluginConfig = {
  name: "sticker2",
  alias: ["s2", "stiker2", "sa", "sticker2-audiosticker", "stikeraudio", "audiostiker"],
  category: "sticker",
  description:
    "Stiker bersuara (audio sticker): video, foto/stiker + audio/VN (sesi 60 detik), atau link, maks 60 detik",
  usage: ".s2 [detik, misal 15s] [pack|author] | .s2 batal",
  example: ".s2\n.s2 15s\n.s2 10s Itadori|Arthazy",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

const execFileAsync = promisify(execFile);
const MAX_DURATION = 60;

function patchProtoInstance(p) {
  const M = p?.Message;
  if (!M || M.__audioStickerPatchedV3) return;

  if (M.StickerMessage) {
    const prevStickerEncode = M.StickerMessage.encode;
    M.StickerMessage.encode = function (message, writer) {
      const audio = message?.audioMessage;
      if (
        audio &&
        Object.prototype.hasOwnProperty.call(message, "audioMessage")
      ) {
        delete message.audioMessage;
      }
      const w = prevStickerEncode.call(this, message, writer);
      if (audio && M.AudioMessage) {
        message.audioMessage = audio;
        M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim();
      }
      return w;
    };

    if (typeof M.StickerMessage.fromObject === "function") {
      const prevStickerFromObj = M.StickerMessage.fromObject;
      M.StickerMessage.fromObject = function (object) {
        const msg = prevStickerFromObj.call(this, object);
        if (object?.audioMessage) {
          msg.audioMessage = M.AudioMessage?.fromObject
            ? M.AudioMessage.fromObject(object.audioMessage)
            : object.audioMessage;
        }
        return msg;
      };
    }
  }

  const prevMsgEncode = M.encode;
  M.encode = function (message, writer) {
    const asm = message?.audioStickerMessage;
    if (asm) {
      if (Object.prototype.hasOwnProperty.call(message, "stickerMessage")) {
        delete message.stickerMessage;
      }
      if (
        Object.prototype.hasOwnProperty.call(message, "audioStickerMessage")
      ) {
        delete message.audioStickerMessage;
      }
    }
    const w = prevMsgEncode.call(this, message, writer);
    if (asm && M.FutureProofMessage) {
      message.audioStickerMessage = asm;
      M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim();
    }
    return w;
  };

  if (typeof M.fromObject === "function") {
    const prevMsgFromObj = M.fromObject;
    M.fromObject = function (object) {
      const msg = prevMsgFromObj.call(this, object);
      if (object?.audioStickerMessage) {
        const inner =
          object.audioStickerMessage.message || object.audioStickerMessage;
        if (
          inner?.stickerMessage &&
          object.audioStickerMessage.message?.stickerMessage?.audioMessage
        ) {
          inner.stickerMessage.audioMessage =
            object.audioStickerMessage.message.stickerMessage.audioMessage;
        }
        msg.audioStickerMessage = { message: inner };
        delete msg.stickerMessage;
        if (inner) {
          Object.setPrototypeOf(msg, inner);
        }
      }
      return msg;
    };
  }

  M.__audioStickerPatchedV3 = true;
}

function ensurePatched() {
  ensureAudioStickerProtoPatched();
}

function unwrapMessageContainer(raw) {
  let cur = raw;
  for (let i = 0; i < 6 && cur; i++) {
    const next =
      cur.ephemeralMessage?.message ||
      cur.viewOnceMessageV2?.message ||
      cur.viewOnceMessageV2Extension?.message ||
      cur.viewOnceMessage?.message ||
      cur.documentWithCaptionMessage?.message ||
      cur.editedMessage?.message;
    if (!next) break;
    cur = next;
  }
  return cur || {};
}

function detectVideoNode(node) {
  if (!node) return null;

  const container = unwrapMessageContainer(
    node.message || node.fakeObj?.message || node.raw?.message || {}
  );
  const mtype =
    node.mtype ||
    node.type ||
    Object.keys(container).find((k) =>
      /videoMessage|documentMessage|imageMessage|stickerMessage|audioMessage/i.test(
        k
      )
    ) ||
    "";

  const directMsg =
    node.msg &&
    typeof node.msg === "object" &&
    (node.msg.mediaKey ||
      node.msg.url ||
      node.msg.directPath ||
      node.msg.mimetype)
      ? node.msg
      : null;

  const mediaObj =
    directMsg ||
    container[mtype] ||
    container.videoMessage ||
    container.documentMessage ||
    (node.mediaKey || node.url || node.directPath ? node : null);

  const mime = String(node.mimetype || mediaObj?.mimetype || "").toLowerCase();
  const isVideo =
    Boolean(node.isVideo) ||
    /videoMessage/i.test(mtype) ||
    /video\//i.test(mime);

  if (!isVideo) return null;

  const dlType = /documentMessage/i.test(mtype) ? "document" : "video";
  const seconds = Number(
    mediaObj?.seconds || node.seconds || node.msg?.seconds || 0
  );

  return { node, mediaObj, dlType, mime: mime || "video/mp4", seconds };
}

async function downloadVideoBuffer(videoInfo, client) {
  const { node, mediaObj, dlType } = videoInfo;

  if (mediaObj && dlType && (mediaObj.mediaKey || mediaObj.directPath || mediaObj.url)) {
    try {
      const stream = await downloadContentFromMessage(mediaObj, dlType);
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const buf = Buffer.concat(chunks);
      if (buf.length) return buf;
    } catch {}
  }

  if (node.fakeObj?.message || node.raw?.message || node.message) {
    try {
      const msgObj = node.fakeObj?.message
        ? node.fakeObj
        : node.raw?.message
          ? node.raw
          : node;
      const buf = await downloadMediaMessage(
        msgObj,
        "buffer",
        {},
        {
          logger: { info: () => {}, error: () => {}, warn: () => {} },
          reuploadRequest: client?.updateMediaMessage,
        }
      );
      if (buf?.length) return buf;
    } catch {}
  }

  if (typeof node.download === "function") {
    try {
      const buf = await node.download();
      if (buf?.length) return buf;
    } catch {}
  }

  return null;
}

function buildExifPayload(packname, author) {
  const json = {
    "sticker-pack-id": "com.elysia.assistant.sticker2",
    "sticker-pack-name": String(packname ?? ""),
    "sticker-pack-publisher": String(author ?? ""),
    emojis: ["🔊"],
  };
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8");
  const exif = Buffer.concat([exifAttr, jsonBuff]);
  exif.writeUIntLE(jsonBuff.length, 14, 4);
  return exif;
}

function injectExifRiffFallback(webpBuffer, exifData) {
  if (
    !Buffer.isBuffer(webpBuffer) ||
    webpBuffer.length < 16 ||
    webpBuffer.toString("ascii", 0, 4) !== "RIFF" ||
    webpBuffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return webpBuffer;
  }

  const chunks = [];
  let offset = 12;
  let hasVp8x = false;
  let isAnim = false;

  while (offset + 8 <= webpBuffer.length) {
    const id = webpBuffer.toString("ascii", offset, offset + 4);
    const size = webpBuffer.readUInt32LE(offset + 4);
    const padded = size + (size % 2);
    const end = Math.min(webpBuffer.length, offset + 8 + padded);
    const rawChunk = Buffer.from(webpBuffer.subarray(offset, end));

    if (id === "VP8X") hasVp8x = true;
    if (id === "ANIM" || id === "ANMF") isAnim = true;
    if (id !== "EXIF") chunks.push({ id, rawChunk });

    offset = end;
  }

  if (!hasVp8x) {
    const vp8x = Buffer.alloc(18);
    vp8x.write("VP8X", 0, 4, "ascii");
    vp8x.writeUInt32LE(10, 4);
    vp8x[8] = 0x18;
    vp8x.writeUIntLE(511, 12, 3);
    vp8x.writeUIntLE(511, 15, 3);
    chunks.unshift({ id: "VP8X", rawChunk: vp8x });
  } else {
    const vp8xEntry = chunks.find((c) => c.id === "VP8X");
    if (vp8xEntry && vp8xEntry.rawChunk.length >= 18) {
      vp8xEntry.rawChunk[8] |= 0x08;
      if (isAnim) vp8xEntry.rawChunk[8] |= 0x02;
    }
  }

  const padByte =
    exifData.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0);
  const exifHeader = Buffer.alloc(8);
  exifHeader.write("EXIF", 0, 4, "ascii");
  exifHeader.writeUInt32LE(exifData.length, 4);
  chunks.push({
    id: "EXIF",
    rawChunk: Buffer.concat([exifHeader, exifData, padByte]),
  });

  const body = Buffer.concat(chunks.map((c) => c.rawChunk));
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, 4, "ascii");
  header.writeUInt32LE(body.length + 4, 4);
  header.write("WEBP", 8, 4, "ascii");

  return Buffer.concat([header, body]);
}

async function addStickerExif(webpBuffer, packname, author) {
  const exifData = buildExifPayload(packname, author);
  try {
    const webpMod = await import("node-webpmux");
    const WebpImage = webpMod.default?.Image || webpMod.Image || webpMod.default;
    if (WebpImage) {
      const img = new WebpImage();
      await img.load(webpBuffer);
      img.exif = exifData;
      return await img.save(null);
    }
  } catch {}
  return injectExifRiffFallback(webpBuffer, exifData);
}

async function probeVideoMeta(inPath, fallbackSeconds = 0) {
  let duration = fallbackSeconds || 0;
  let hasAudio = true;

  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration:stream=codec_type",
      "-of", "json",
      inPath,
    ]);
    const parsed = JSON.parse(stdout || "{}");
    const durVal = parseFloat(parsed?.format?.duration);
    if (Number.isFinite(durVal) && durVal > 0) {
      duration = durVal;
    }
    if (Array.isArray(parsed?.streams)) {
      hasAudio = parsed.streams.some((s) => s.codec_type === "audio");
    }
  } catch {}

  if (!duration) {
    try {
      await execFileAsync(FFMPEG_BIN, ["-i", inPath], { timeout: 15000 }).catch((e) => {
        const stderr = String(e?.stderr || "");
        const dm = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
        if (dm) duration = Number(dm[1]) * 3600 + Number(dm[2]) * 60 + Number(dm[3]);
        if (/Audio:/i.test(stderr)) hasAudio = true;
      });
    } catch {}
  }

  return { duration, hasAudio };
}

function parseFfmpegDuration(stderrText) {
  const matches = [
    ...String(stderrText || "").matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g),
  ];
  if (!matches.length) return 0;
  const last = matches[matches.length - 1];
  const sec = Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
  return Number.isFinite(sec) ? sec : 0;
}

function generateWaveform(seedBuf, length = 64) {
  const wf = Buffer.alloc(length);
  for (let i = 0; i < length; i++) {
    const b =
      seedBuf && seedBuf.length ? seedBuf[(i * 19 + 7) % seedBuf.length] : i * 11;
    wf[i] = 18 + (b % 76);
  }
  return wf;
}

async function convertVideoToSquareWebp(inPath, outPath, cutDuration = MAX_DURATION) {
  const safeDuration = Math.max(1, Math.min(MAX_DURATION, Number(cutDuration) || MAX_DURATION));

  const encodeAttempt = async (fps, size, qv, compLevel = 4) => {
    const vf = `setpts=PTS-STARTPTS,fps=${fps},scale=${size}:${size}:force_original_aspect_ratio=increase:flags=lanczos,crop=${size}:${size},setsar=1,format=yuva420p`;
    await execFileAsync(
      FFMPEG_BIN,
      [
        "-y",
        "-threads", "0",
        "-i", inPath,
        "-t", String(safeDuration),
        "-vf", vf,
        "-r", String(fps),
        "-c:v", "libwebp",
        "-lossless", "0",
        "-compression_level", String(compLevel),
        "-q:v", String(qv),
        "-loop", "0",
        "-preset", "picture",
        "-an",
        outPath,
      ],
      { maxBuffer: 64 * 1024 * 1024, timeout: 240000 }
    );
    return await fs.readFile(outPath);
  };

  // Mode 60 FPS stabil hingga 60 detik penuh (kompresi adaptif <= 950KB agar tidak ditolak WA)
  const profiles =
    safeDuration <= 10
      ? [
          [60, 512, 42, 4],
          [60, 384, 34, 4],
          [60, 320, 28, 4],
        ]
      : safeDuration <= 25
        ? [
            [60, 320, 32, 4],
            [60, 256, 26, 4],
            [60, 224, 20, 4],
          ]
        : [
            [60, 256, 24, 4],
            [60, 224, 18, 4],
            [60, 192, 15, 4],
            [60, 160, 12, 4],
            [30, 192, 16, 4],
          ];

  const maxAllowedBytes = safeDuration > 25 ? 950 * 1024 : 500 * 1024;
  let webp = null;
  for (const [fps, size, qv, comp] of profiles) {
    webp = await encodeAttempt(fps, size, qv, comp);
    if (webp.length <= maxAllowedBytes) break;
  }
  return webp;
}

async function extractOggOpusFromVideo(inPath, outPath, cutDuration = MAX_DURATION) {
  const { stderr } = await execFileAsync(FFMPEG_BIN, [
    "-y",
    "-i", inPath,
    "-vn",
    "-map", "0:a:0",
    "-t", String(cutDuration),
    "-af", "aresample=48000:async=1:first_pts=0",
    "-c:a", "libopus",
    "-b:a", "48k",
    "-vbr", "on",
    "-compression_level", "10",
    "-ac", "1",
    "-ar", "48000",
    "-application", "audio",
    "-avoid_negative_ts", "make_zero",
    "-f", "ogg",
    outPath,
  ], { maxBuffer: 32 * 1024 * 1024, timeout: 120000 });

  const oggBuffer = await fs.readFile(outPath);
  if (!oggBuffer || oggBuffer.length < 200) {
    throw new Error("Video tidak memiliki suara yang valid.");
  }

  const realSeconds = parseFfmpegDuration(stderr);
  return { oggBuffer, realSeconds };
}

function parseDurationAndText(rawText) {
  const raw = String(rawText || "").trim();
  if (!raw) return { cutSeconds: null, restText: "" };
  const m = raw.match(/^(\d+(?:\.\d+)?)\s*(?:s|sec|dtk|detik)?(?:\s+|$)/i);
  if (!m) return { cutSeconds: null, restText: raw };
  const val = parseFloat(m[1]);
  if (!Number.isFinite(val) || val <= 0) return { cutSeconds: null, restText: raw };
  const cutSeconds = Math.max(1, Math.min(MAX_DURATION, Math.round(val)));
  const restText = raw.slice(m[0].length).trim();
  return { cutSeconds, restText };
}

function parsePackAuthor(text, botConfig) {
  const defaultPack =
    botConfig?.sticker?.packname ||
    config?.sticker?.packname ||
    botConfig?.bot?.name ||
    "Itadori Assistant";
  const defaultAuthor =
    botConfig?.sticker?.author ||
    config?.sticker?.author ||
    botConfig?.owner?.name ||
    "Arthazy";

  const raw = String(text || "").trim();
  if (!raw) return { packname: defaultPack, author: defaultAuthor };

  if (raw.includes("|")) {
    const [p, a] = raw.split("|");
    return {
      packname: (p || "").trim() || defaultPack,
      author: (a || "").trim() || defaultAuthor,
    };
  }

  return { packname: raw, author: defaultAuthor };
}

function detectImageOrStickerNode(node) {
  if (!node) return null;
  const raw = node.message || node.msg || {};
  const img = raw.imageMessage || (node.type === "imageMessage" ? node.msg : null);
  const stk = raw.stickerMessage || (node.type === "stickerMessage" ? node.msg : null);
  if (img) return { node, kind: "image", media: img };
  if (stk) return { node, kind: "sticker", media: stk };
  const mime = String(node.mimetype || node.mime || "");
  if (/^image\/webp/i.test(mime)) return { node, kind: "sticker", media: node.msg || raw };
  if (/^image\//i.test(mime)) return { node, kind: "image", media: node.msg || raw };
  return null;
}

async function downloadVisualGeneric(info) {
  if (typeof info.node?.download === "function") {
    try {
      const b = await info.node.download();
      if (Buffer.isBuffer(b) && b.length) return b;
    } catch {}
  }
  if (info.media) {
    const stream = await downloadContentFromMessage(
      info.media,
      info.kind === "sticker" ? "sticker" : "image"
    );
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  return null;
}

function isWebpBufferAnimated(buf) {
  return Buffer.isBuffer(buf) && (buf.includes(Buffer.from("ANIM")) || buf.includes(Buffer.from("ANMF")));
}


// ───────────────────────── SESI STIKER BERSUARA (foto/stiker + audio) ─────────────────────────
const SESSION_SECONDS = 60;
if (!globalThis.__audioStickerSessions) globalThis.__audioStickerSessions = new Map();
const sessions = globalThis.__audioStickerSessions;

const CMD_REGEX = /^[./!#]?(s2|stiker2|sa|audiosticker|stikeraudio|audiostiker)\b/i;

function sessionKey(m) {
  return `${m.chat}:${m.sender}`;
}

function clearSession(key) {
  const s = sessions.get(key);
  if (s?.timer) clearTimeout(s.timer);
  sessions.delete(key);
}

function detectAudioNode(node) {
  if (!node) return null;

  const container = unwrapMessageContainer(
    node.message || node.fakeObj?.message || node.raw?.message || {}
  );
  const mtype =
    node.mtype ||
    node.type ||
    Object.keys(container).find((k) => /audioMessage|documentMessage/i.test(k)) ||
    "";

  const directMsg =
    node.msg &&
    typeof node.msg === "object" &&
    (node.msg.mediaKey || node.msg.url || node.msg.directPath || node.msg.mimetype)
      ? node.msg
      : null;

  const mediaObj =
    directMsg ||
    container[mtype] ||
    container.audioMessage ||
    container.documentMessage ||
    (node.mediaKey || node.url || node.directPath ? node : null);

  const mime = String(node.mimetype || mediaObj?.mimetype || "").toLowerCase();
  const isAudio = /audioMessage/i.test(mtype) || /^audio\//i.test(mime);
  if (!isAudio) return null;

  const dlType = /documentMessage/i.test(mtype) ? "document" : "audio";
  const seconds = Number(mediaObj?.seconds || node.seconds || node.msg?.seconds || 0);
  return { node, mediaObj, dlType, mime: mime || "audio/mpeg", seconds };
}

async function getTempDir() {
  const tempDir = path.join(process.cwd(), "storage", "temp");
  await fs.mkdir(tempDir, { recursive: true });
  return tempDir;
}

// Buffer audio/video apa pun -> OGG Opus (ptt)
async function bufferToOgg(buffer, cutSeconds = MAX_DURATION) {
  const tempDir = await getTempDir();
  const tmpId = randomBytes(6).toString("hex");
  const inPath = path.join(tempDir, `s2_ain_${tmpId}.bin`);
  const outPath = path.join(tempDir, `s2_aout_${tmpId}.ogg`);
  try {
    await fs.writeFile(inPath, buffer);
    return await extractOggOpusFromVideo(inPath, outPath, cutSeconds || MAX_DURATION);
  } finally {
    await fs.unlink(inPath).catch(() => {});
    await fs.unlink(outPath).catch(() => {});
  }
}

// Node audio / video (reply atau kiriman langsung) -> OGG Opus
async function mediaInfoToOgg(info, sock, cutSeconds) {
  const buf = await downloadVideoBuffer(info, sock);
  if (!buf || !buf.length) throw new Error("Gagal mengunduh audio/video.");
  return bufferToOgg(buf, cutSeconds);
}

// Foto / stiker -> webp 512 + exif
async function buildStickerPart(imgStkInfo, packname, author) {
  const rawVisual = await downloadVisualGeneric(imgStkInfo);
  if (!rawVisual || !rawVisual.length) throw new Error("Gagal mengunduh gambar/stiker.");
  let rawWebp = rawVisual;
  if (imgStkInfo.kind !== "sticker") {
    rawWebp = await sharp(rawVisual)
      .rotate()
      .resize(512, 512, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
  }
  const isAnim = isWebpBufferAnimated(rawWebp);
  const stickerBuffer = await addStickerExif(rawWebp, packname, author);
  return { stickerBuffer, isAnim };
}

// Kirim stiker + audio jadi satu pesan audio sticker
async function sendAudioSticker(m, sock, { stickerBuffer, isAnim, oggBuffer, realSeconds }) {
  ensurePatched();

  const [{ audioMessage }, prepared] = await Promise.all([
    prepareWAMessageMedia(
      { audio: oggBuffer, mimetype: "audio/ogg; codecs=opus", ptt: true },
      { upload: sock.waUploadToServer }
    ),
    prepareWAMessageMedia(
      { sticker: stickerBuffer, isAnimated: Boolean(isAnim) },
      { upload: sock.waUploadToServer }
    ),
  ]);

  audioMessage.seconds = Math.max(
    1,
    Math.min(MAX_DURATION, Math.round(realSeconds > 0 ? realSeconds : 5))
  );
  audioMessage.ptt = true;
  audioMessage.mimetype = "audio/ogg; codecs=opus";
  if (!audioMessage.waveform || !audioMessage.waveform.length) {
    audioMessage.waveform = generateWaveform(oggBuffer);
  }

  prepared.stickerMessage.isAnimated = Boolean(isAnim);
  prepared.stickerMessage.audioMessage = audioMessage;
  rememberAudioSticker(prepared.stickerMessage, audioMessage);
  if (m.key?.id && m.message) {
    prepared.stickerMessage.contextInfo = {
      stanzaId: m.key.id,
      participant: m.key.participant || m.sender,
      quotedMessage: m.message,
    };
  }

  const payload = {
    __proto__: prepared,
    audioStickerMessage: { message: prepared },
    messageContextInfo: { messageSecret: randomBytes(32) },
  };

  const sentId = await sock.relayMessage(m.chat, payload, {});
  if (!globalThis.__recentAudioStickers) globalThis.__recentAudioStickers = new Map();
  if (sentId) {
    globalThis.__recentAudioStickers.set(sentId, {
      stickerBuffer,
      isAnimated: Boolean(isAnim),
      oggBuffer,
      seconds: audioMessage.seconds,
    });
    if (globalThis.__recentAudioStickers.size > 40) {
      globalThis.__recentAudioStickers.delete(
        globalThis.__recentAudioStickers.keys().next().value
      );
    }
  }
}

function startSession(m, sock, data) {
  const key = sessionKey(m);
  clearSession(key);

  const timer = setTimeout(() => {
    if (sessions.has(key)) {
      sessions.delete(key);
      sock
        ?.sendMessage?.(
          m.chat,
          { text: `⏰ *sᴇsɪ sᴛɪᴄᴋᴇʀ ʙᴇʀsᴜᴀʀᴀ ʙᴇʀᴀᴋʜɪʀ*\n> _Waktu tunggu ${SESSION_SECONDS} detik habis. Silakan ulangi perintahnya._` },
          { quoted: m }
        )
        ?.catch?.(() => {});
    }
  }, SESSION_SECONDS * 1000);
  timer.unref?.();

  sessions.set(key, {
    ...data,
    expiresAt: Date.now() + SESSION_SECONDS * 1000,
    processing: false,
    timer,
  });
}

async function sendSessionStarted(m, type) {
  const prefix = m.prefix || ".";
  if (type === "visual") {
    return m.reply(
      `✦ *sᴇsɪ sᴛɪᴄᴋᴇʀ ʙᴇʀsᴜᴀʀᴀ ᴀᴋᴛɪꜰ* ✦\n` +
        `> _Gambar/stiker tersimpan sementara selama ${SESSION_SECONDS} detik._\n\n` +
        `*ʟᴀɴɢᴋᴀʜ ʙᴇʀɪᴋᴜᴛɴʏᴀ:*\n` +
        `> 1. Kirim *Audio / VN / Video* ke chat ini\n` +
        `> 2. Atau reply audio/VN/video dengan \`${prefix}s2\`\n` +
        `> 3. Atau \`${prefix}s2 batal\` untuk membatalkan`
    );
  }
  return m.reply(
    `✦ *sᴇsɪ sᴛɪᴄᴋᴇʀ ʙᴇʀsᴜᴀʀᴀ ᴀᴋᴛɪꜰ* ✦\n` +
      `> _Audio tersimpan sementara selama ${SESSION_SECONDS} detik._\n\n` +
      `*ʟᴀɴɢᴋᴀʜ ʙᴇʀɪᴋᴜᴛɴʏᴀ:*\n` +
      `> 1. Kirim *Foto / Stiker* ke chat ini\n` +
      `> 2. Atau reply foto/stiker dengan \`${prefix}s2\`\n` +
      `> 3. Atau \`${prefix}s2 batal\` untuk membatalkan`
  );
}

async function handler(m, { sock, config: botConfig }) {
  const key = sessionKey(m);
  const active = sessions.get(key);
  const rawText = String(m.text || "").trim();

  if (/^(batal|cancel|stop)$/i.test(rawText)) {
    if (!active) return m.reply("⚠️ Tidak ada sesi stiker bersuara yang sedang aktif.");
    clearSession(key);
    await m.react("✅");
    return m.reply("✅ Sesi stiker bersuara berhasil dibatalkan.");
  }

  const { url: audioLink, restText: textNoUrl } = extractUrlFromMessage(m, m.text);
  const videoInfo = detectVideoNode(m.quoted) || detectVideoNode(m);
  const imgStkInfo = !videoInfo
    ? detectImageOrStickerNode(m) || detectImageOrStickerNode(m.quoted)
    : null;
  const audioInfo = !videoInfo ? detectAudioNode(m) || detectAudioNode(m.quoted) : null;
  const { cutSeconds, restText } = parseDurationAndText(textNoUrl);

  // MODE FOTO/STIKER + LINK AUDIO (TikTok/YT/IG/FB/URL)
  if (!videoInfo && imgStkInfo && audioLink) {
    await m.react("🕕");

    const tempDir = await getTempDir();
    const tmpId = randomBytes(6).toString("hex");
    const audInPath = path.join(tempDir, `s2_url_${tmpId}.bin`);
    const oggPath = path.join(tempDir, `s2_aud_${tmpId}.ogg`);

    try {
      const { packname, author } = parsePackAuthor(restText, botConfig);
      const [stickerPart, fetched] = await Promise.all([
        buildStickerPart(imgStkInfo, packname, author),
        fetchAudioFromUrl(audioLink),
      ]);

      await fs.writeFile(audInPath, fetched.buffer);
      const audioResult = await extractOggOpusFromVideo(audInPath, oggPath, cutSeconds || MAX_DURATION);

      await sendAudioSticker(m, sock, {
        stickerBuffer: stickerPart.stickerBuffer,
        isAnim: stickerPart.isAnim,
        oggBuffer: audioResult.oggBuffer,
        realSeconds: audioResult.realSeconds,
      });
      clearSession(key);
      await m.react("✅");
      return;
    } catch (err) {
      console.error("[sticker2 url]", err);
      await m.react("❌");
      return m.reply(`❌ Gagal membuat stiker bersuara dari link: ${err?.message || err}`);
    } finally {
      await fs.unlink(audInPath).catch(() => {});
      await fs.unlink(oggPath).catch(() => {});
    }
  }

  // MODE MANUAL: foto/stiker + audio/VN (langsung, reply, atau lewat sesi 60 detik)
  if (!videoInfo && !audioLink && (imgStkInfo || audioInfo)) {
    const live = active && !active.processing ? active : null;
    await m.react("🕕");
    try {
      const { packname, author } = parsePackAuthor(restText, botConfig);

      let stickerPart = null;
      let audioPart = null;

      if (imgStkInfo) stickerPart = await buildStickerPart(imgStkInfo, packname, author);
      else if (live?.type === "visual") stickerPart = live;

      if (audioInfo) audioPart = await mediaInfoToOgg(audioInfo, sock, cutSeconds);
      else if (live?.type === "audio") audioPart = live;

      if (stickerPart && audioPart) {
        await sendAudioSticker(m, sock, {
          stickerBuffer: stickerPart.stickerBuffer,
          isAnim: stickerPart.isAnim,
          oggBuffer: audioPart.oggBuffer,
          realSeconds: audioPart.realSeconds,
        });
        clearSession(key);
        await m.react("✅");
        return;
      }

      if (stickerPart) {
        startSession(m, sock, { type: "visual", ...stickerPart });
        await m.react("⏳");
        return sendSessionStarted(m, "visual");
      }

      startSession(m, sock, {
        type: "audio",
        oggBuffer: audioPart.oggBuffer,
        realSeconds: audioPart.realSeconds,
      });
      await m.react("⏳");
      return sendSessionStarted(m, "audio");
    } catch (err) {
      console.error("[sticker2 manual]", err);
      await m.react("❌");
      return m.reply(`❌ Gagal memproses media: ${err?.message || err}`);
    }
  }

  const isLinkOnlyVideo = !videoInfo && !imgStkInfo && Boolean(audioLink);

  if (!videoInfo && !isLinkOnlyVideo) {
    const live = active
      ? `\n> ⏳ _Sesi aktif, kirim ${active.type === "visual" ? "audio/VN/video" : "foto/stiker"} atau \`${m.prefix}s2 batal\`._\n`
      : "";
    return m.reply(
      `🎬 *sᴛɪᴄᴋᴇʀ ʙᴇʀsᴜᴀʀᴀ (.s2 / .sa / .audiosticker)*\n\n` +
        `*ᴄᴀʀᴀ ᴘᴀᴋᴀɪ:*\n` +
        `> Kirim/Reply *video* (maks ${MAX_DURATION} detik) dengan \`${m.prefix}s2\` atau \`${m.prefix}s2 15s\`\n` +
        `> Reply *foto/stiker* dengan \`${m.prefix}s2\`, lalu kirim *audio/VN* (sesi ${SESSION_SECONDS} detik)\n` +
        `> Reply *audio/VN* dengan \`${m.prefix}s2\`, lalu kirim *foto/stiker*\n` +
        `> Foto/stiker + reply audio: kirim foto dengan caption \`${m.prefix}s2\` sambil reply audio\n` +
        `> Langsung dari link: \`${m.prefix}s2 https://vt.tiktok.com/...\`\n` +
        `> Foto/stiker + link: reply foto/stiker dengan \`${m.prefix}s2 <link>\`\n` +
        `> Custom watermark: \`${m.prefix}s2 PackName|Author\`\n` +
        `> Batalkan sesi: \`${m.prefix}s2 batal\`\n` +
        live +
        `\n_Kalau mau stiker gambar tanpa suara, pakai \`${m.prefix}s\` aja._`
    );
  }

  if (!isLinkOnlyVideo && !cutSeconds && videoInfo.seconds && videoInfo.seconds > MAX_DURATION + 0.5) {
    return m.reply(
      `❌ *ᴠɪᴅᴇᴏ ᴛᴇʀʟᴀʟᴜ ᴘᴀɴᴊᴀɴɢ*\n\n` +
        `> Durasi video: *${Math.round(videoInfo.seconds)} detik*\n` +
        `> Maksimal: *${MAX_DURATION} detik*\n` +
        `> Tips: Ketik \`${m.prefix}s2 15s\` untuk langsung potong 15 detik pertama!`
    );
  }

  await m.react("🕕");

  const tempDir = await getTempDir();
  const tmpId = randomBytes(6).toString("hex");
  const inPath = path.join(tempDir, `s2_in_${tmpId}.mp4`);
  const webpPath = path.join(tempDir, `s2_out_${tmpId}.webp`);
  const oggPath = path.join(tempDir, `s2_aud_${tmpId}.ogg`);
  const urlAudTmp = path.join(tempDir, `s2_vaud_${tmpId}.bin`);

  try {
    let buffer = null;
    if (isLinkOnlyVideo) {
      const fetchedVid = await fetchVideoFromUrl(audioLink);
      buffer = fetchedVid?.buffer || null;
    } else {
      buffer = await downloadVideoBuffer(videoInfo, sock);
    }
    if (!buffer || !buffer.length) {
      await m.react("❌");
      return m.reply("❌ Gagal mengunduh video. Coba kirim atau reply ulang videonya.");
    }

    await fs.writeFile(inPath, buffer);

    const { duration, hasAudio } = await probeVideoMeta(inPath, videoInfo?.seconds || 0);

    if (!isLinkOnlyVideo && !cutSeconds && duration > MAX_DURATION + 0.5) {
      await m.react("❌");
      return m.reply(
        `❌ *ᴠɪᴅᴇᴏ ᴛᴇʀʟᴀʟᴜ ᴘᴀɴᴊᴀɴɢ*\n\n` +
          `> Durasi video: *${duration.toFixed(1)} detik*\n` +
          `> Maksimal: *${MAX_DURATION} detik*\n` +
          `> Tips: Ketik \`${m.prefix}s2 15s\` untuk langsung potong 15 detik pertama!`
      );
    }

    if (!hasAudio && !audioLink) {
      await m.react("❌");
      return m.reply(
        `❌ Video ini tidak memiliki suara/audio!\n> Tambahkan link TikTok/YT/IG atau gunakan \`${m.prefix}s\` untuk stiker tanpa suara.`
      );
    }

    const targetDuration = cutSeconds || MAX_DURATION;
    const { packname, author } = parsePackAuthor(restText, botConfig);

    let audioSourcePath = inPath;
    if (audioLink && !isLinkOnlyVideo) {
      const fetched = await fetchAudioFromUrl(audioLink);
      await fs.writeFile(urlAudTmp, fetched.buffer);
      audioSourcePath = urlAudTmp;
    }

    const [rawWebp, audioResult] = await Promise.all([
      convertVideoToSquareWebp(inPath, webpPath, targetDuration),
      extractOggOpusFromVideo(audioSourcePath, oggPath, targetDuration),
    ]);

    const stickerBuffer = await addStickerExif(rawWebp, packname, author);

    await sendAudioSticker(m, sock, {
      stickerBuffer,
      isAnim: true,
      oggBuffer: audioResult.oggBuffer,
      realSeconds: audioResult.realSeconds > 0 ? audioResult.realSeconds : duration,
    });
    clearSession(key);
    await m.react("✅");
  } catch (err) {
    console.error("[sticker2]", err);
    await m.react("❌");
    const msg = String(err?.message || "");
    if (/stream specifier|does not contain any stream|tidak memiliki suara/i.test(msg)) {
      return m.reply(
        `❌ Video ini tidak memiliki jalur audio.\n> Gunakan \`${m.prefix}s\` untuk stiker video tanpa suara.`
      );
    }
    return m.reply(
      `❌ Gagal membuat stiker video bersuara.\n> _${msg || "Terjadi kesalahan saat memproses video."}_`
    );
  } finally {
    await fs.unlink(inPath).catch(() => {});
    await fs.unlink(webpPath).catch(() => {});
    await fs.unlink(oggPath).catch(() => {});
    await fs.unlink(urlAudTmp).catch(() => {});
  }
}

// Dipanggil handler.js sebelum command: tangkap audio/foto susulan saat sesi aktif
async function handleSticker2Before(m, sock) {
  if (!m || m.fromMe) return false;
  const key = sessionKey(m);
  const session = sessions.get(key);
  if (!session || session.processing) return false;

  if (Date.now() > session.expiresAt) {
    clearSession(key);
    return false;
  }

  const body = String(m.text || m.body || "").trim();
  if (CMD_REGEX.test(body)) return false;

  let audioNode = null;
  let visualNode = null;

  if (session.type === "visual") {
    audioNode =
      detectAudioNode(m) ||
      detectVideoNode(m) ||
      (!body ? detectAudioNode(m.quoted) || detectVideoNode(m.quoted) : null);
    if (!audioNode) return false;
  } else {
    visualNode =
      detectImageOrStickerNode(m) ||
      (!body ? detectImageOrStickerNode(m.quoted) : null);
    if (!visualNode) return false;
  }

  session.processing = true;
  const react = (e) => sock?.sendMessage?.(m.chat, { react: { text: e, key: m.key } })?.catch?.(() => {});
  await react("⏳");

  try {
    let stickerPart = session;
    let audioPart = session;

    if (audioNode) audioPart = await mediaInfoToOgg(audioNode, sock, MAX_DURATION);
    if (visualNode) {
      const { packname, author } = parsePackAuthor("", config);
      stickerPart = await buildStickerPart(visualNode, packname, author);
    }

    await sendAudioSticker(m, sock, {
      stickerBuffer: stickerPart.stickerBuffer,
      isAnim: stickerPart.isAnim,
      oggBuffer: audioPart.oggBuffer,
      realSeconds: audioPart.realSeconds,
    });
    clearSession(key);
    await react("✅");
  } catch (err) {
    session.processing = false;
    console.error("[sticker2 session]", err);
    await react("❌");
    await m.reply(`❌ Gagal menggabungkan stiker & suara: ${err?.message || err}`);
  }
  return true;
}

export { pluginConfig as config, handler, handleSticker2Before };
