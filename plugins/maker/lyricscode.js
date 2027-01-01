/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ plugin: lyricscode / lyricsdev (Original: Jeselynn | Recode: Kyuu)
————–· 「 YT: ARTHAZYY 」·–————
 */
import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import { spawn } from "child_process";
import axios from "axios";
import { createCanvas } from "@napi-rs/canvas";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import config from "../../config.js";

const FFMPEG_BIN = ffmpegInstaller?.path || "ffmpeg";

const pluginConfig = {
  name: "lyricscode",
  alias: ["vslirik", "lyricsdev", "lyricsmotion"],
  category: "maker",
  description: "Membuat video lyrics code motion 60 FPS dari judul lagu atau file audio/VN (5-60 detik)",
  usage: ".vslirik / .lyricscode <judul lagu> [mm:ss-mm:ss] | reply audio + .vslirik [judul] [mm:ss-mm:ss]",
  example: ".vslirik seize the day avenged sevenfold 0:58-1:25",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 2,
  isEnabled: true,
};

const getTempFile = (name, type, ext) =>
  path.join(os.tmpdir(), `${name}-${type}-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`);
const safeUnlink = (file) => {
  try {
    if (file) fs.unlinkSync(file);
  } catch {}
};

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 60;
const MAX_CLIP_SECONDS = 60;
const MIN_CLIP_SECONDS = 5;
const DEFAULT_CLIP_SECONDS = 30;
const LYRICS_LOOKUP_TIMEOUT = 25_000;

const FONT_FAMILY =
  '"JetBrains Mono", "Roboto Mono", "DejaVu Sans Mono", "Liberation Mono", Menlo, Consolas, monospace';
const FONT_SIZE = 80;
const LINE_H = 128;
const PAD_X = 60;
const ROTATION = -0.06;
const ANCHOR_Y = 0.46;
const CARET_X = 0.62;
const BLUR_SHIFT = 1800;

const COLORS = {
  fn: "#82aaff",
  id: "#f78c6c",
  str: "#c3e88d",
  p: "#c8d3f5",
  kw: "#c792ea",
  type: "#ffcb6b",
  cm: "#697098",
  plain: "#d6deeb",
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hashString(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h;
}

function formatClock(sec) {
  const total = Math.max(0, Math.round(sec));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

const TIME = "\\d+(?::\\d{1,2}){0,2}(?:\\.\\d+)?";
const RANGE_RE = new RegExp(`(?:^|\\s)(${TIME})\\s*(?:-|–|—|\\bto\\b)\\s*(${TIME})\\s*$`, "i");

function parseTimeToken(token) {
  const parts = String(token || "").trim().split(":");
  if (!parts.length || parts.length > 3) return NaN;
  let total = 0;
  for (const part of parts) {
    if (!/^\d+(?:\.\d+)?$/.test(part)) return NaN;
    total = total * 60 + Number(part);
  }
  return total;
}

function parseClipRange(input) {
  const text = String(input || "").trim();
  const match = text.match(RANGE_RE);
  if (!match) return { query: text, start: null, end: null };
  const start = parseTimeToken(match[1]);
  const end = parseTimeToken(match[2]);
  if (Number.isNaN(start) || Number.isNaN(end)) return { query: text, start: null, end: null };
  return { query: text.slice(0, match.index).trim(), start, end };
}

function checkClipLength(start, end) {
  if (!(end > start)) return "Waktu akhir harus lebih besar dari waktu mulai.";
  const length = end - start;
  if (length > MAX_CLIP_SECONDS + 1e-6) {
    return `Durasi video maksimal ${MAX_CLIP_SECONDS} detik, kamu meminta ${Math.round(length)} detik.`;
  }
  if (length < MIN_CLIP_SECONDS - 1e-6) {
    return `Durasi video minimal ${MIN_CLIP_SECONDS} detik.`;
  }
  return "";
}

const slug = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function selectLyricLines(parsedLrc, startSec, endSec, offsetSec = 0) {
  const duration = endSec - startSec;
  const startMs = startSec * 1000;
  const endMs = endSec * 1000;
  const shiftMs = Number.isFinite(offsetSec) ? offsetSec * 1000 : 0;
  const lines = [];
  const fallback = [];
  for (let i = 0; i < parsedLrc.length; i += 1) {
    const item = parsedLrc[i];
    const rawText = item.text;
    const timeStamp = item.timeStamp + shiftMs;
    if (!slug(rawText)) continue;

    const hasExplicitEnd = Number.isFinite(item.endStamp) && item.endStamp > item.timeStamp;
    const nextStamp = i + 1 < parsedLrc.length
      ? parsedLrc[i + 1].timeStamp + shiftMs
      : (hasExplicitEnd ? item.endStamp + shiftMs : Math.max(endMs, timeStamp + 6000));
    const vocalEndMs = hasExplicitEnd
      ? Math.min(item.endStamp + shiftMs, nextStamp + 300)
      : nextStamp;

    if (vocalEndMs <= startMs + 250 || timeStamp >= endMs - 150) continue;

    const rawStartSec = (timeStamp - startMs) / 1000;
    const rawEndSec = Math.max(vocalEndMs - startMs, timeStamp - startMs + 500) / 1000;
    const start = Math.max(0, rawStartSec);
    const end = Math.min(duration, rawEndSec);
    if (end - start < 0.2) continue;

    const spans = Array.isArray(item.spans) && item.spans.length
      ? item.spans.map((sp) => ({
          text: sp.text,
          start: (sp.startMs + shiftMs - startMs) / 1000,
          end: (sp.endMs + shiftMs - startMs) / 1000,
        }))
      : null;

    const entry = {
      text: String(rawText).trim(),
      start,
      end,
      rawStart: rawStartSec,
      rawEnd: rawEndSec,
      hasExplicitEnd,
      spans,
      preElapsed: rawStartSec < 0 ? Math.min(Math.abs(rawStartSec), Math.max(0, rawEndSec - 0.2)) : 0,
    };
    if (timeStamp < startMs - 700) {
      fallback.push(entry);
    } else {
      lines.push(entry);
    }
  }
  return lines.length ? lines : fallback;
}

const T = (text, type) => ({ text, type });

function lyricToCode(text) {
  const w = slug(text).split(" ").filter(Boolean).slice(0, 14);
  if (!w.length) return [];
  const j = (arr) => arr.join("_");
  const h = hashString(text) % 5;

  if (w.length === 1) {
    return [{ indent: 1, tokens: [T(w[0], "fn"), T("()", "p"), T(";", "p")] }];
  }
  if (w.length === 2) {
    return [{ indent: 1, tokens: [T(w[0], "id"), T(".", "p"), T(w[1], "fn"), T("()", "p"), T(";", "p")] }];
  }
  if (h === 1 && w.length >= 5) {
    return [
      { indent: 1, tokens: [T(w[0], "id"), T(".", "p"), T(w[1], "fn"), T("(", "p"), T(w[2], "id"), T(")", "p")] },
      { indent: 2, tokens: [T(".", "p"), T(w[3], "fn"), T("(", "p"), T(`"${j(w.slice(4))}"`, "str"), T(")", "p"), T(";", "p")] },
    ];
  }
  if (h === 2) {
    return [
      { indent: 1, tokens: [T(w[0], "id"), T(".", "p"), T(w[1], "fn"), T("(", "p")] },
      { indent: 2, tokens: [T(`"${j(w.slice(2))}"`, "str"), T(",", "p")] },
      { indent: 1, tokens: [T(")", "p"), T(";", "p")] },
    ];
  }
  if (h === 3) {
    return [
      {
        indent: 1,
        tokens: [T("let", "kw"), T(" ", "plain"), T(j(w.slice(0, 2)), "fn"), T(" = ", "p"), T(j(w.slice(2)), "id"), T(";", "p")],
      },
    ];
  }
  if (h === 4 && w.length >= 4) {
    return [
      {
        indent: 1,
        tokens: [
          T(w[0], "id"), T(".", "p"), T(w[1], "fn"), T("(", "p"), T(j(w.slice(2)), "id"), T(")", "p"),
          T(".", "p"), T("await", "kw"), T(";", "p"),
        ],
      },
    ];
  }

  const methodWords = w.length >= 5 ? 2 : 1;
  const method = w.slice(1, 1 + methodWords);
  const rest = w.slice(1 + methodWords);
  return [
    {
      indent: 1,
      tokens: [T(w[0], "id"), T(".", "p"), T(j(method), "fn"), T("(", "p"), T(j(rest), "id"), T(")", "p"), T(";", "p")],
    },
  ];
}

function buildTimedWordsFromSpans(spans) {
  if (!Array.isArray(spans) || spans.length < 2) return null;
  const words = [];
  let curText = "";
  let curStart = null;
  let curEnd = null;

  const flush = () => {
    const cleaned = slug(curText);
    if (cleaned && curStart !== null) {
      const parts = cleaned.split(" ").filter(Boolean);
      const spanDur = Math.max(0.08, (curEnd ?? curStart) - curStart);
      const totalChars = parts.reduce((n, p) => n + p.length, 0) || 1;
      let acc = 0;
      for (const p of parts) {
        const wStart = curStart + spanDur * (acc / totalChars);
        acc += p.length;
        const wEnd = curStart + spanDur * (acc / totalChars);
        words.push({ word: p, start: wStart, end: Math.max(wStart + 0.04, wEnd) });
      }
    }
    curText = "";
    curStart = null;
    curEnd = null;
  };

  for (const sp of spans) {
    const raw = String(sp.text || "");
    if (!raw) continue;
    const hasLeadingSpace = /^\s/.test(raw);
    const hasTrailingSpace = /\s$/.test(raw);
    if (hasLeadingSpace && curText) flush();

    const pieces = raw.trim().split(/\s+/).filter(Boolean);
    if (!pieces.length) {
      if (curText) flush();
      continue;
    }

    if (pieces.length === 1) {
      if (curStart === null) curStart = sp.start;
      curEnd = Math.max(curEnd ?? sp.start, sp.end);
      curText += pieces[0];
      if (hasTrailingSpace) flush();
    } else {
      if (curText) flush();
      const sDur = Math.max(0.08, sp.end - sp.start);
      const chars = pieces.reduce((n, p) => n + p.length, 0) || 1;
      let acc = 0;
      for (let idx = 0; idx < pieces.length; idx += 1) {
        const p = pieces[idx];
        const wStart = sp.start + sDur * (acc / chars);
        acc += p.length;
        const wEnd = sp.start + sDur * (acc / chars);
        const cleaned = slug(p);
        if (cleaned) {
          words.push({ word: cleaned, start: wStart, end: Math.max(wStart + 0.04, wEnd) });
        }
      }
    }
  }
  if (curText) flush();
  return words.length >= 2 ? words : null;
}

function buildCharTimelineForCode(code, lyric) {
  const timedWords = buildTimedWordsFromSpans(lyric.spans);
  if (!timedWords) return null;

  const fullCode = code.map((l) => l.tokens.map((t) => t.text).join("")).join("");
  const total = fullCode.length;
  if (!total) return null;

  const lyricWords = slug(lyric.text).split(" ").filter(Boolean).slice(0, 14);
  if (!lyricWords.length || timedWords.length < Math.min(2, lyricWords.length)) return null;

  // Temukan posisi setiap kata lirik di dalam string kode yang dihasilkan
  const wordMatches = [];
  let cursor = 0;
  let twIdx = 0;
  for (let wi = 0; wi < lyricWords.length && twIdx < timedWords.length; wi += 1) {
    const w = lyricWords[wi];
    const pos = fullCode.indexOf(w, cursor);
    if (pos === -1) continue;
    // Cocokkan dengan timedWord terdekat
    let picked = timedWords[twIdx];
    for (let look = twIdx; look < Math.min(timedWords.length, twIdx + 3); look += 1) {
      if (timedWords[look].word === w) {
        picked = timedWords[look];
        twIdx = look + 1;
        break;
      }
    }
    if (picked === timedWords[twIdx]) twIdx += 1;
    wordMatches.push({ pos, len: w.length, start: picked.start, end: picked.end });
    cursor = pos + w.length;
  }

  if (wordMatches.length < 2) return null;

  const charTimes = new Array(total);
  let prevEnd = wordMatches[0].start;
  let filledTo = 0;

  for (let i = 0; i < wordMatches.length; i += 1) {
    const wm = wordMatches[i];
    // Tanda baca/spasi sebelum kata ini muncul tepat saat kata ini mulai dinyanyikan (agar jeda vokal terasa pas)
    const glueStart = i === 0 ? wm.start : Math.max(prevEnd, wm.start - 0.12);
    const glueCount = wm.pos - filledTo;
    for (let k = 0; k < glueCount; k += 1) {
      const frac = glueCount > 1 ? k / glueCount : 0;
      charTimes[filledTo + k] = lerp(glueStart, wm.start, frac);
    }
    // Huruf-huruf kata ini diketik mengikuti durasi vokal kata aslinya
    const wDur = Math.max(0.06, wm.end - wm.start);
    for (let k = 0; k < wm.len; k += 1) {
      charTimes[wm.pos + k] = wm.start + wDur * (k / wm.len);
    }
    filledTo = wm.pos + wm.len;
    prevEnd = wm.end;
  }

  // Penutup sintaks (seperti ").await;" atau ");") muncul cepat tepat setelah kata terakhir selesai
  const tailCount = total - filledTo;
  for (let k = 0; k < tailCount; k += 1) {
    charTimes[filledTo + k] = prevEnd + 0.18 * ((k + 1) / Math.max(1, tailCount));
  }

  // Pastikan urutan waktu selalu monoton tidak mundur
  for (let i = 1; i < total; i += 1) {
    if (charTimes[i] < charTimes[i - 1]) charTimes[i] = charTimes[i - 1];
  }
  return charTimes;
}

function buildScript({ lyrics, title, artist, durationSec }) {
  const cleanTitle = String(title || "")
    .replace(/\(.*?\)|\[.*?\]|【.*?】/g, " ")
    .replace(/\b(official|lyrics?|lyric video|music video|video|audio|mv)\b/gi, " ")
    .trim();
  const fnName = slug(cleanTitle || title).split(" ").filter(Boolean).slice(0, 5).join("_") || "lyrics";
  const comment = `// ${[title, artist].filter(Boolean).join(" - ")}`.slice(0, 60);
  const lines = [
    { header: true, indent: 0, tokens: [T("use", "kw"), T(" lyrics::{", "p"), T("Song", "type"), T(", ", "p"), T("Artist", "type"), T("};", "p")] },
    { header: true, indent: 0, tokens: [T(comment, "cm")] },
    {
      header: true,
      indent: 0,
      tokens: [
        T("async", "kw"), T(" ", "plain"), T("fn", "kw"), T(" ", "plain"), T(fnName, "fn"), T("()", "p"),
        T(" -> ", "p"), T("Result", "type"), T("<()> {", "p"),
      ],
    },
  ];

  const entries = [];
  for (const lyric of lyrics) {
    const code = lyricToCode(lyric.text);
    if (!code.length) continue;
    const first = lines.length;
    for (const line of code) lines.push({ header: false, ...line });
    const total = code.reduce((n, l) => n + l.tokens.reduce((c, t) => c + t.text.length, 0), 0);

    // 1. Jika sumber TTML punya timestamp per-kata, ikuti timing vokal kata per kata secara persis
    const charTimes = buildCharTimelineForCode(code, lyric);
    if (charTimes) {
      const doneAt = charTimes[charTimes.length - 1];
      entries.push({
        first,
        last: lines.length - 1,
        total,
        start: Math.max(0, charTimes[0]),
        doneAt,
        charTimes,
      });
      continue;
    }

    // 2. Jika sumber LRC per-baris: gunakan jarak vokal ASLI (rawEnd - rawStart, tidak terpotong batas akhir klip)
    //    dan batas atas dinamis sesuai jumlah kata agar baris pelan/panjang (8-11 detik) TIDAK ngebut!
    const rawStart = Number.isFinite(lyric.rawStart) ? lyric.rawStart : lyric.start;
    const rawEnd = Number.isFinite(lyric.rawEnd) ? lyric.rawEnd : lyric.end;
    const trueGap = Math.max(0.25, rawEnd - rawStart);
    const wordCount = Math.max(1, slug(lyric.text).split(" ").filter(Boolean).length);
    const dynamicMax = lyric.hasExplicitEnd
      ? trueGap
      : clamp(wordCount * 1.95, 5.0, 14.0);
    const fillRatio = lyric.hasExplicitEnd ? 0.95 : 0.90;
    const fullTypeSeconds = clamp(trueGap * fillRatio, Math.min(0.6, trueGap * 0.92), dynamicMax);
    const preRatio =
      lyric.preElapsed > 0 ? clamp(lyric.preElapsed / Math.max(0.4, fullTypeSeconds), 0, 0.75) : 0;
    const remainTypeSeconds = Math.max(0.25, fullTypeSeconds * (1 - preRatio));

    entries.push({
      first,
      last: lines.length - 1,
      total,
      start: lyric.start,
      typeSeconds: remainTypeSeconds,
      preRatio,
      doneAt: lyric.start + remainTypeSeconds,
      charTimes: null,
    });
  }

  const closeIndex = lines.length;
  lines.push({ header: false, indent: 0, tokens: [T("}", "p")] });
  const lastDone = entries.length ? Math.max(...entries.map((e) => e.doneAt)) : 0;

  for (const line of lines) {
    line.text = line.tokens.map((t) => t.text).join("");
    line.length = line.text.length;
  }

  const enterTimes = lines.map(() => -Infinity);
  for (const entry of entries) {
    let offset = 0;
    for (let L = entry.first; L <= entry.last; L += 1) {
      if (entry.charTimes) {
        enterTimes[L] = Math.max(0, entry.charTimes[Math.min(offset, entry.charTimes.length - 1)]);
      } else {
        const lineFrac = offset / Math.max(1, entry.total);
        const adjFrac = entry.preRatio > 0
          ? clamp((lineFrac - entry.preRatio) / Math.max(0.05, 1 - entry.preRatio), 0, 1)
          : lineFrac;
        enterTimes[L] = entry.start + entry.typeSeconds * adjFrac;
      }
      offset += lines[L].length;
    }
  }
  const zoomSeconds = clamp(durationSec * 0.06, 0.65, 1.1);
  const closeTime = Math.min(durationSec - 0.35, Math.max(lastDone, durationSec - zoomSeconds));
  enterTimes[closeIndex] = closeTime;

  return { lines, entries, enterTimes, closeIndex, closeTime, zoomSeconds: durationSec - closeTime, durationSec, title, artist };
}

function revealedAt(script, t) {
  const { lines, entries, closeIndex, closeTime } = script;
  const revealed = lines.map((l) => (l.header ? l.length : 0));
  for (const entry of entries) {
    let count = 0;
    if (entry.charTimes) {
      if (t < entry.charTimes[0]) continue;
      for (let i = 0; i < entry.charTimes.length; i += 1) {
        if (entry.charTimes[i] <= t) count = i + 1;
        else break;
      }
    } else {
      if (t < entry.start) continue;
      const baseRatio = entry.preRatio || 0;
      const progress = clamp(baseRatio + ((t - entry.start) / entry.typeSeconds) * (1 - baseRatio), 0, 1);
      count = Math.min(entry.total, 1 + Math.floor(progress * entry.total));
    }
    let remaining = count;
    for (let L = entry.first; L <= entry.last && remaining > 0; L += 1) {
      revealed[L] = Math.min(lines[L].length, remaining);
      remaining -= revealed[L];
    }
  }
  revealed[closeIndex] = t >= closeTime ? 1 : 0;
  return revealed;
}

function activeLineAt(script, t) {
  let active = 0;
  for (let L = 0; L < script.lines.length; L += 1) {
    if (script.enterTimes[L] <= t) active = L;
  }
  return active;
}

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function createRenderer(ctx, script, options = {}) {
  const width = options.width || WIDTH;
  const height = options.height || HEIGHT;
  const blurEnabled = options.blur !== false;
  const { lines, durationSec, zoomSeconds } = script;

  ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`;
  const charW = ctx.measureText("M").width || FONT_SIZE * 0.6;

  const gutterW = Math.round(charW * 2.4);
  const maxChars = Math.max(...lines.map((l) => l.indent * 4 + l.length));
  const docW = PAD_X * 2 + gutterW + maxChars * charW;
  const finalZoom = Math.min((width * 0.9) / docW, (height * 0.78) / (lines.length * LINE_H), 0.6);
  const zoomStart = durationSec - zoomSeconds;

  const allFnSet = new Set();
  for (const line of lines) for (const tok of line.tokens) if (tok.type === "fn") allFnSet.add(tok.text);
  const allFnWords = [...allFnSet];

  const titleText = script.title || "Lyrics Motion";
  const artistText = script.artist || "";

  const bgGradient = ctx.createRadialGradient(width / 2, height * 0.45, 80, width / 2, height * 0.5, height * 0.8);
  bgGradient.addColorStop(0, "#121624");
  bgGradient.addColorStop(0.55, "#0a0d16");
  bgGradient.addColorStop(1, "#040508");

  const glowGradient = ctx.createRadialGradient(width * 0.5, height * 0.46, 20, width * 0.5, height * 0.46, width * 0.65);
  glowGradient.addColorStop(0, "rgba(130,170,255,0.14)");
  glowGradient.addColorStop(0.5, "rgba(199,146,234,0.06)");
  glowGradient.addColorStop(1, "rgba(0,0,0,0)");

  const barGradient = ctx.createLinearGradient(0, 0, width, 0);
  barGradient.addColorStop(0, "#82aaff");
  barGradient.addColorStop(0.5, "#c792ea");
  barGradient.addColorStop(1, "#c3e88d");

  let camX = null;
  let camLine = null;

  const lineY = (L) => L * LINE_H;
  const textX = (chars) => PAD_X + gutterW + chars * charW;

  function drawText(text, x, y, color, alpha, blur, z) {
    if (blur > 0.4) {
      ctx.shadowColor = rgba(color, alpha);
      ctx.shadowBlur = blur * z;
      ctx.shadowOffsetX = -BLUR_SHIFT * Math.sin(ROTATION);
      ctx.shadowOffsetY = BLUR_SHIFT * Math.cos(ROTATION);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y - BLUR_SHIFT / z);
      ctx.shadowColor = "rgba(0,0,0,0)";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    } else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.globalAlpha = 1;
    }
  }

  function drawLine(L, revealed, blur, alpha, z, withSquiggle, isActive = false, showLineNum = true) {
    const line = lines[L];
    const baseline = lineY(L) + FONT_SIZE * 0.34;
    if (showLineNum) {
      const numStr = String(L + 1).padStart(2, "0");
      drawText(numStr, PAD_X, baseline, isActive ? "#82aaff" : "#4a5375", alpha * (isActive ? 0.95 : 0.65), blur, z);
    }
    let x = textX(line.indent * 4);
    let left = revealed;
    for (const token of line.tokens) {
      if (left <= 0) break;
      const shown = token.text.slice(0, left);
      left -= shown.length;
      drawText(shown, x, baseline, COLORS[token.type] || COLORS.plain, alpha, blur, z);
      if (token.type === "str" && withSquiggle && blur < 1) {
        const y0 = baseline + 16;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 4;
        ctx.beginPath();
        const end = x + shown.length * charW;
        for (let sx = x, k = 0; sx < end; sx += 9, k += 1) {
          const sy = y0 + (k % 2 ? 6 : 0);
          if (sx === x) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      x += shown.length * charW;
    }
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPopup(line, L, revealed, strength) {
    let pos = 0;
    let target = null;
    for (const token of line.tokens) {
      if (revealed > pos && revealed < pos + token.text.length && (token.type === "fn" || token.type === "id")) {
        target = { token, typed: revealed - pos, start: pos };
      }
      pos += token.text.length;
    }
    if (!target || target.typed < 2 || strength <= 0.01) return;
    const suffix = target.token.type === "fn" ? "()" : "";
    const decoyPool = allFnWords.filter((word) => word !== target.token.text);
    const decoy = decoyPool.length ? decoyPool[hashString(target.token.text) % decoyPool.length] : "let_go";
    const rows = [target.token.text + suffix, decoy + (suffix || "()")];
    const popupFont = Math.round(FONT_SIZE * 0.5);
    ctx.font = `${popupFont}px ${FONT_FAMILY}`;
    const rowH = 64;
    const innerW = Math.max(...rows.map((r) => ctx.measureText(r).width));
    const w = innerW + 100;
    const x = textX(line.indent * 4 + target.start) - 8;
    const y = lineY(L) + LINE_H * 0.5 + 6;

    ctx.globalAlpha = strength;
    ctx.shadowColor = "rgba(0,0,0,0.72)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#151821";
    roundedRect(x, y, w, rowH * 2 + 12, 10);
    ctx.fill();
    ctx.shadowColor = "rgba(0,0,0,0)";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = "#222838";
    roundedRect(x + 6, y + 6, w - 12, rowH, 8);
    ctx.fill();
    rows.forEach((row, i) => {
      const ry = y + 6 + i * rowH;
      ctx.fillStyle = i === 0 ? "#82aaff" : "#697098";
      ctx.fillRect(x + 26, ry + rowH / 2 - 9, 18, 18);
      ctx.fillStyle = i === 0 ? "#e6edf3" : "#a6accd";
      ctx.fillText(row, x + 62, ry + rowH / 2 + popupFont * 0.34);
    });
    ctx.globalAlpha = 1;
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`;
  }

  function drawFrame(t, dt = 1 / FPS) {
    const revealed = revealedAt(script, t);
    const active = activeLineAt(script, t);

    camLine = camLine === null ? active : camLine + (active - camLine) * (1 - Math.exp(-dt * 4.2));

    const caretWorldX = textX(lines[active].indent * 4 + revealed[active]);
    const targetX = Math.max(0, caretWorldX + 10 - width * CARET_X);
    camX = camX === null ? targetX : camX + (targetX - camX) * (1 - Math.exp(-dt * 4.5));

    const e = t <= zoomStart ? 0 : easeInOutCubic(clamp((t - zoomStart) / zoomSeconds, 0, 1));
    const endZoom = Math.max(0.84, finalZoom);
    const zoom = Math.exp(lerp(0, Math.log(endZoom), e));
    const sx = width / 2;
    const sy = lerp(height * ANCHOR_Y, height * 0.48, e);
    const cx = lerp(camX + width / 2, Math.max(width / 2, camX + width / 2 - 40), e);
    const cy = lerp(lineY(camLine), lineY(Math.max(0, active - 0.5)), e);
    const focus = 1 - e * 0.45;

    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 1.4);
    ctx.fillStyle = glowGradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ROTATION * (0.35 + 0.65 * focus));
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    ctx.textBaseline = "alphabetic";
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`;

    if (focus > 0.01) {
      const bandY = lineY(camLine) - LINE_H * 0.5;
      ctx.globalAlpha = focus;
      ctx.fillStyle = "rgba(130,170,255,0.11)";
      ctx.fillRect(cx - 4000, bandY, 8000, LINE_H);
      ctx.fillStyle = "rgba(130,170,255,0.45)";
      ctx.fillRect(cx - 4000, bandY, 8000, 3);
      ctx.fillRect(cx - 4000, bandY + LINE_H - 3, 8000, 3);
      ctx.fillStyle = "#c792ea";
      ctx.fillRect(PAD_X - 24, bandY + 10, 6, LINE_H - 20);
      ctx.globalAlpha = 1;
    }

    for (let L = 0; L < lines.length; L += 1) {
      if (revealed[L] <= 0) continue;
      const d = Math.abs(L - camLine);
      if (focus > 0.5 && d > 4.5) continue;
      const blur = blurEnabled ? clamp((d - 0.3) * 6.5, 0, 15) * focus : 0;
      const alpha = lerp(1, clamp(1 - d * 0.16, 0.35, 1), focus);
      drawLine(L, revealed[L], blur, alpha, zoom, true, L === active);
    }

    if (focus > 0.01) {
      const activeLine = lines[active];

      const flipY = lineY(camLine) + LINE_H * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 3000, flipY, 6000, LINE_H * 0.85);
      ctx.clip();
      ctx.translate(0, flipY);
      ctx.scale(1, -1);
      ctx.translate(0, -flipY);
      drawLine(active, revealed[active], 0, 0.13 * focus, zoom, false, false, false);
      ctx.restore();

      drawPopup(activeLine, active, revealed[active], focus);

      const blink = revealed[active] < activeLine.length || Math.floor(t * 2) % 2 === 0;
      if (blink) {
        ctx.save();
        ctx.fillStyle = "#c3e88d";
        ctx.shadowColor = "#c3e88d";
        ctx.shadowBlur = 14;
        ctx.globalAlpha = focus;
        ctx.fillRect(caretWorldX + 2, lineY(active) - FONT_SIZE * 0.62, 7, FONT_SIZE * 1.0);
        ctx.restore();
      }
    }

    ctx.restore();

    const hudW = width - 72;
    const hudH = 74;
    const hudX = 36;
    const hudY = 38;
    ctx.save();
    ctx.fillStyle = "rgba(16, 20, 34, 0.78)";
    roundedRect(hudX, hudY, hudW, hudH, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(130, 170, 255, 0.28)";
    ctx.lineWidth = 2;
    roundedRect(hudX, hudY, hudW, hudH, 20);
    ctx.stroke();

    const eqColors = ["#82aaff", "#c792ea", "#c3e88d", "#ffcb6b"];
    for (let b = 0; b < 4; b += 1) {
      const hFrac = 0.28 + 0.72 * Math.abs(Math.sin(t * (4.2 + b * 1.1) + b * 1.3));
      const bh = Math.round(30 * hFrac);
      ctx.fillStyle = eqColors[b];
      roundedRect(hudX + 22 + b * 9, hudY + 37 - bh / 2, 5, bh, 2.5);
      ctx.fill();
    }

    ctx.textBaseline = "middle";
    ctx.font = `bold 23px ${FONT_FAMILY}`;
    const label = artistText ? `${titleText} — ${artistText}` : titleText;
    const maxLabelW = hudW - 104;
    let shownLabel = label;
    while (shownLabel.length > 4 && ctx.measureText(shownLabel).width > maxLabelW) {
      shownLabel = `${shownLabel.slice(0, -2)}…`;
    }
    ctx.fillStyle = "#e6edf3";
    ctx.fillText(shownLabel, hudX + 74, hudY + hudH / 2 + 1);
    ctx.restore();

    const prog = clamp(t / Math.max(0.1, durationSec), 0, 1);
    const barW = width - 72;
    const barX = 36;
    const barY = height - 62;
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    roundedRect(barX, barY, barW, 6, 3);
    ctx.fill();
    if (prog > 0.005) {
      ctx.fillStyle = barGradient;
      ctx.shadowColor = "rgba(130, 170, 255, 0.65)";
      ctx.shadowBlur = 10;
      roundedRect(barX, barY, Math.max(8, barW * prog), 6, 3);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.textBaseline = "top";
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    ctx.fillStyle = "#82aaff";
    ctx.fillText(formatClock(t), barX, barY + 14);
    ctx.fillStyle = "#697098";
    const totalStr = formatClock(durationSec);
    const totalW = ctx.measureText(totalStr).width;
    ctx.fillText(totalStr, barX + barW - totalW, barY + 14);
    ctx.restore();

    if (t < 0.4) {
      ctx.globalAlpha = 1 - t / 0.4;
      ctx.fillStyle = "#050608";
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    } else if (t > durationSec - 0.6) {
      ctx.globalAlpha = clamp((t - (durationSec - 0.6)) / 0.6, 0, 1);
      ctx.fillStyle = "#050608";
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }

  return { drawFrame, charW, finalZoom };
}

function rawPixels(canvas, ctx) {
  if (typeof canvas.data === "function") {
    const data = canvas.data();
    return Buffer.isBuffer(data) ? data : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength);
}

async function renderLyricsVideo({
  createCanvas: canvasFactory,
  audioPath,
  outputPath,
  startSec,
  durationSec,
  script,
  blur = true,
  timeoutMs = 6 * 60 * 1000,
}) {
  const canvas = canvasFactory(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const renderer = createRenderer(ctx, script, { blur });
  const totalFrames = Math.round(durationSec * FPS);
  const fadeOutStart = Math.max(0, durationSec - 0.8);
  const startNum = Math.max(0, Number(startSec) || 0);
  const durNum = Math.max(0.5, Number(durationSec) || 5);
  // Decode & trim audio secara presisi (sample-accurate) agar sinkron 100% dengan frame 0 (tanpa drift MP3 VBR)
  const audioFilter =
    `atrim=start=${startNum.toFixed(3)}:duration=${durNum.toFixed(3)},` +
    `asetpts=PTS-STARTPTS,` +
    `afade=t=in:d=0.25,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.8`;

  const ffmpeg = spawn(
    FFMPEG_BIN,
    [
      "-hide_banner", "-loglevel", "error", "-y",
      "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${WIDTH}x${HEIGHT}`, "-r", String(FPS), "-i", "pipe:0",
      "-i", audioPath,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "libx264", "-preset", "superfast", "-crf", "23", "-pix_fmt", "yuv420p",
      "-r", String(FPS), "-vsync", "cfr",
      "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2",
      "-af", audioFilter,
      "-t", durNum.toFixed(3), "-shortest", "-movflags", "+faststart", outputPath,
    ],
    { stdio: ["pipe", "ignore", "pipe"] },
  );

  let stderr = "";
  let ffmpegExited = false;
  ffmpeg.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-4000);
  });
  const finished = new Promise((resolve, reject) => {
    ffmpeg.on("error", (err) => {
      ffmpegExited = true;
      if (err?.code === "ENOENT") {
        reject(new Error("ffmpeg tidak ditemukan di server"));
      } else {
        reject(err);
      }
    });
    ffmpeg.on("close", (code) => {
      ffmpegExited = true;
      return code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}: ${stderr.trim()}`));
    });
  });
  finished.catch(() => {});
  ffmpeg.stdin.on("error", () => {});

  const timer = setTimeout(() => ffmpeg.kill("SIGKILL"), timeoutMs);
  timer.unref?.();
  try {
    for (let i = 0; i < totalFrames; i += 1) {
      if (ffmpegExited) break;
      renderer.drawFrame(i / FPS, 1 / FPS);
      if (!ffmpeg.stdin.write(rawPixels(canvas, ctx))) {
        await Promise.race([new Promise((resolve) => ffmpeg.stdin.once("drain", resolve)), finished]);
      }
      if (i % 30 === 29) await new Promise((resolve) => setImmediate(resolve));
    }
    if (!ffmpegExited) ffmpeg.stdin.end();
    await finished;
  } catch (err) {
    try { ffmpeg.kill("SIGKILL"); } catch {}
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const motion = {
  WIDTH, HEIGHT, FPS, MAX_CLIP_SECONDS, MIN_CLIP_SECONDS, formatClock, parseClipRange,
  checkClipLength, selectLyricLines, buildScript, renderLyricsVideo,
};

const play = (() => {
  const logger = {
    debug: () => {},
    error: (...a) => console.error(...a),
  };

  const YT_URL_RE = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/i;
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const SEARCH_TIMEOUT = 15_000;
  const PROVIDER_TIMEOUT = 40_000;
  const DOWNLOAD_TIMEOUT = 60_000;
  const RETRY_COUNT = 2;
  const RETRY_DELAY = 900;
  const MAX_DURATION_SECONDS = 22 * 60;
  const LYRICS_TIMEOUT = 10_000;
  const LYRICS_AUDIO_TOLERANCE = 2;
  const LYRICS_END_SLACK_SECONDS = 3;
  const LRCLIB_URL = "https://lrclib.net/api";
  const YTM_URL = "https://music.youtube.com/youtubei/v1";
  const YTM_HL = process.env.YTM_HL || "en";
  const YTM_GL = process.env.YTM_GL || "US";
  const YTM_COOKIE = process.env.YTM_COOKIE || "";
  const BETTERLYRICS_URL = "https://lyrics-api.boidu.dev/getLyrics";
  const UNISON_URL = "https://unison.boidu.dev/lyrics";
  const LYRICS_PROVIDER_TIMEOUT = 15_000;
  const SAVETUBE_AES_KEY = "C5D58EF67A7584E4A29F6C35BBC4EB12";

  const http = axios.create({
    headers: { "user-agent": UA },
  });

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function durationToSeconds(text) {
    if (!text) return null;
    const parts = text.split(":").map(Number);
    if (!parts.length || parts.some((n) => Number.isNaN(n))) return null;
    return parts.reduce((acc, n) => acc * 60 + n, 0);
  }

  function normalizeForMatch(text) {
    return String(text || "")
      .normalize("NFKD")
      .toLocaleLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\(.*?\)|\[.*?\]/g, " ")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  async function withRetry(fn, signal, retries = RETRY_COUNT) {
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (signal?.aborted) throw new Error("aborted");
      try {
        return await fn(signal);
      } catch (err) {
        lastErr = err;
        if (signal?.aborted) throw err;
        if (attempt < retries) await sleep(RETRY_DELAY * (attempt + 1));
      }
    }
    throw lastErr;
  }

  function normalizeSearchMatch(text) {
    return String(text || "")
      .normalize("NFKD")
      .toLocaleLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[‘’'`]/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function editDistanceAtMostOne(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;

    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        if (
          i + 1 < a.length &&
          j + 1 < b.length &&
          a[i] === b[j + 1] &&
          a[i + 1] === b[j]
        ) {
          i += 2;
          j += 2;
        } else {
          i++;
          j++;
        }
      }
    }
    if (i < a.length || j < b.length) edits++;
    return edits <= 1;
  }

  function hasMatchingToken(token, tokens) {
    return tokens.some((item) => editDistanceAtMostOne(token, item));
  }

  function scoreSearchCandidate(query, candidate) {
    const q = normalizeSearchMatch(query);
    const title = normalizeSearchMatch(candidate?.title || "");
    const artist = normalizeSearchMatch(candidate?.artist || candidate?.channel || "");
    if (!q || !title) return -1;

    const qTokens = [...new Set(q.split(" ").filter((x) => x.length > 1))];
    const titleTokens = [...new Set(title.split(" ").filter(Boolean))];
    const allTokens = [...new Set(`${title} ${artist}`.split(" ").filter(Boolean))];
    if (!qTokens.length) return -1;

    const titleHits = qTokens.filter((token) => hasMatchingToken(token, titleTokens)).length;
    const allHits = qTokens.filter((token) => hasMatchingToken(token, allTokens)).length;
    const titleCoverage = titleHits / qTokens.length;
    const totalCoverage = allHits / qTokens.length;

    if (titleCoverage < 0.5 || totalCoverage < 0.95) return -1;

    const exactTitle = title === q ? 1 : 0;
    const artistBonus = artist && qTokens.some((token) => hasMatchingToken(token, artist.split(" "))) ? 0.08 : 0;
    const durationBonus = candidate?.durationSec ? 0.01 : 0;
    return totalCoverage * 0.7 + titleCoverage * 0.2 + exactTitle * 0.09 + artistBonus + durationBonus;
  }

  async function searchYoutube(query, signal, returnAll = false) {
    const directId = query.match(YT_URL_RE)?.[1];
    if (directId) {
      return {
        id: directId,
        url: `https://www.youtube.com/watch?v=${directId}`,
        title: null,
        channel: null,
        duration: null,
        thumbnail: null,
      };
    }

    const { data: html } = await http.get("https://www.youtube.com/results", {
      params: { search_query: query, hl: "en", gl: "US" },
      timeout: SEARCH_TIMEOUT,
      signal,
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
        cookie: "CONSENT=YES+1; PREF=hl=en&gl=US;",
      },
    });

    const match =
      html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s) ||
      html.match(/var ytInitialData\s*=\s*(\{.+?\});/s) ||
      html.match(/window\["ytInitialData"\]\s*=\s*(\{.+?\});/s);

    if (!match) {
      if (/consent\.youtube\.com|Before you continue/i.test(html)) {
        throw new Error("blocked by YouTube consent page");
      }
      throw new Error("failed to load YouTube search results");
    }

    let json;
    try {
      json = JSON.parse(match[1]);
    } catch {
      throw new Error("failed to parse YouTube search results");
    }

    const contents =
      json?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];

    const candidates = [];
    for (const c of contents) {
      const d = c?.videoRenderer;
      if (!d?.videoId) continue;
      const title = d.title?.runs?.map((r) => r.text).join("") || "";
      candidates.push({
        id: d.videoId,
        url: `https://www.youtube.com/watch?v=${d.videoId}`,
        title: title || null,
        channel: d.ownerText?.runs?.[0]?.text || null,
        duration: d.lengthText?.simpleText || null,
        thumbnail: d.thumbnail?.thumbnails?.slice(-1)[0]?.url || null,
      });
      if (candidates.length >= 10) break;
    }

    if (!candidates.length) {
      throw new Error(`no YouTube results found for "${query}"`);
    }

    const withinLimit = candidates.filter((c) => {
      const seconds = durationToSeconds(c.duration);
      return seconds === null || seconds <= MAX_DURATION_SECONDS;
    });

    if (!withinLimit.length) {
      throw new Error("all results exceed duration limit");
    }

    const ranked = withinLimit
      .map((candidate) => ({ candidate, score: scoreSearchCandidate(query, candidate) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score);

    if (!ranked.length) {
      throw new Error(`no confidently matching YouTube result for "${query}"`);
    }
    return returnAll ? ranked.slice(0, 8).map((item) => item.candidate) : ranked[0].candidate;
  }

  function ytmPageType(run) {
    return run?.navigationEndpoint?.browseEndpoint?.browseEndpointContextSupportedConfigs
      ?.browseEndpointContextMusicConfig?.pageType;
  }

  function parseYtmItem(item) {
    const runsOf = (col) => col?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
    const flex = item.flexColumns || [];
    const titleRuns = runsOf(flex[0]);
    const title = titleRuns.map((r) => r.text).join("").trim();

    const videoId =
      item.playlistItemData?.videoId ||
      titleRuns.find((r) => r.navigationEndpoint?.watchEndpoint?.videoId)?.navigationEndpoint
        .watchEndpoint.videoId ||
      item.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer
        ?.playNavigationEndpoint?.watchEndpoint?.videoId;
    if (!videoId || !title) return null;

    const metaRuns = flex.slice(1).flatMap(runsOf);
    const artists = metaRuns
      .filter((r) => ["MUSIC_PAGE_TYPE_ARTIST", "MUSIC_PAGE_TYPE_USER_CHANNEL"].includes(ytmPageType(r)))
      .map((r) => r.text.trim())
      .filter(Boolean);
    const album = metaRuns.find((r) => ytmPageType(r) === "MUSIC_PAGE_TYPE_ALBUM")?.text?.trim() || null;

    if (!artists.length) {
      const first = [];
      for (const r of metaRuns) {
        if (/^\s*[•·‧]\s*$/.test(r.text)) break;
        first.push(r.text);
      }
      const text = first.join("").trim();
      if (text && !/^(song|video|episode)$/i.test(text)) artists.push(...text.split(/\s*(?:,|&)\s*/).filter(Boolean));
    }

    const durationText =
      [...metaRuns].reverse().map((r) => r.text.trim()).find((t) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(t)) || null;

    let thumbnail =
      item.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails?.slice(-1)[0]?.url || null;
    if (thumbnail && /googleusercontent\.com|ggpht\.com/.test(thumbnail)) {
      thumbnail = thumbnail.replace(/=w\d+-h\d+[^/]*$/, "=w544-h544-l90-rj");
    }

    return {
      id: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      title,
      channel: artists.join(", ") || null,
      artist: artists[0] || null,
      album,
      duration: durationText,
      durationSec: durationText ? durationToSeconds(durationText) : null,
      thumbnail,
      source: "ytmusic",
    };
  }

  const YTM_ARTIST_PAGES = ["MUSIC_PAGE_TYPE_ARTIST", "MUSIC_PAGE_TYPE_USER_CHANNEL"];
  const ytmRunsText = (runs) => (runs || []).map((r) => r.text).join("").trim();

  function ytmSections(json) {
    return (
      json?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer
        ?.contents ||
      json?.contents?.sectionListRenderer?.contents ||
      []
    );
  }

  function ytmNavPageType(nav) {
    return nav?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig
      ?.pageType;
  }

  function ytmCardNav(card) {
    return card?.onTap || card?.title?.runs?.[0]?.navigationEndpoint;
  }

  function ytmCardIsArtist(card) {
    return YTM_ARTIST_PAGES.includes(ytmNavPageType(ytmCardNav(card)));
  }

  function ytmThumb(url) {
    if (url && /googleusercontent\.com|ggpht\.com/.test(url)) {
      return url.replace(/=w\d+-h\d+[^/]*$/, "=w544-h544-l90-rj");
    }
    return url || null;
  }

  function parseYtmCard(card) {
    const title = ytmRunsText(card.title?.runs);
    const videoId = ytmCardNav(card)?.watchEndpoint?.videoId;
    if (!videoId || !title) return null;

    const runs = card.subtitle?.runs || [];
    const artists = runs
      .filter((r) => YTM_ARTIST_PAGES.includes(ytmPageType(r)))
      .map((r) => r.text.trim())
      .filter(Boolean);
    const album = runs.find((r) => ytmPageType(r) === "MUSIC_PAGE_TYPE_ALBUM")?.text?.trim() || null;

    if (!artists.length) {
      const segments = [[]];
      for (const r of runs) {
        if (/^\s*[•·‧]\s*$/.test(r.text)) segments.push([]);
        else segments[segments.length - 1].push(r.text);
      }
      const guess = (segments[1] || []).join("").trim();
      if (guess && !/^\d{1,2}:\d{2}/.test(guess)) artists.push(...guess.split(/\s*(?:,|&)\s*/).filter(Boolean));
    }

    const durationText =
      [...runs].reverse().map((r) => r.text.trim()).find((t) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(t)) || null;
    const thumbnail = ytmThumb(
      card.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails?.slice(-1)[0]?.url,
    );

    return {
      id: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      title,
      channel: artists.join(", ") || null,
      artist: artists[0] || null,
      album,
      duration: durationText,
      durationSec: durationText ? durationToSeconds(durationText) : null,
      thumbnail,
      source: "ytmusic",
    };
  }

  function ytmSearchHeaders() {
    const headers = {
      "content-type": "application/json",
      origin: "https://music.youtube.com",
      referer: "https://music.youtube.com/",
      "x-origin": "https://music.youtube.com",
      cookie: "CONSENT=YES+1; SOCS=CAI",
    };
    if (YTM_COOKIE) {
      const sapisid =
        YTM_COOKIE.match(/(?:^|;\s*)SAPISID=([^;]+)/)?.[1] ||
        YTM_COOKIE.match(/(?:^|;\s*)__Secure-3PAPISID=([^;]+)/)?.[1];
      headers.cookie = YTM_COOKIE;
      if (sapisid) {
        const ts = Math.floor(Date.now() / 1000);
        const hash = crypto
          .createHash("sha1")
          .update(`${ts} ${sapisid} https://music.youtube.com`)
          .digest("hex");
        headers.authorization = `SAPISIDHASH ${ts}_${hash}`;
        headers["x-goog-authuser"] = "0";
      }
    }
    return headers;
  }

  function findStringByKey(node, key) {
    if (Array.isArray(node)) {
      for (const n of node) {
        const r = findStringByKey(n, key);
        if (r) return r;
      }
    } else if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) {
        if (k === key && typeof v === "string") return v;
        const r = findStringByKey(v, key);
        if (r) return r;
      }
    }
    return null;
  }

  function ytmItemKind(entry, shelfTitle) {
    if (/^(songs?|tracks?)$/i.test(shelfTitle)) return "song";
    if (/^videos?$/i.test(shelfTitle)) return "video";
    if (shelfTitle) return null;
    const label = entry?.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]?.text?.trim();
    if (/^song$/i.test(label || "")) return "song";
    if (/^video$/i.test(label || "")) return "video";
    const type = findStringByKey(entry, "musicVideoType") || "";
    if (/_ATV$/.test(type)) return "song";
    if (/_(OMV|UGC|OFFICIAL_SOURCE_MUSIC)$/.test(type)) return "video";
    return null;
  }

  async function searchYtMusic(query, signal) {
    const d = new Date(Date.now() - 24 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    const clientVersion = `1.${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}.01.00`;

    const { data: json } = await http.post(
      `${YTM_URL}/search`,
      {
        context: { client: { clientName: "WEB_REMIX", clientVersion, hl: YTM_HL, gl: YTM_GL }, user: {} },
        query,
      },
      {
        params: { prettyPrint: false },
        timeout: SEARCH_TIMEOUT,
        signal,
        headers: ytmSearchHeaders(),
      },
    );

    const songsShelf = [];
    const videosShelf = [];
    const cardRelated = [];
    let topCard = null;

    const walk = (node, shelfTitle = "") => {
      if (Array.isArray(node)) return node.forEach((n) => walk(n, shelfTitle));
      if (!node || typeof node !== "object") return undefined;
      for (const [key, value] of Object.entries(node)) {
        if (key === "musicCardShelfRenderer") {
          const top = parseYtmCard(value);
          if (top) topCard = { ...top, pickedFrom: "top-card" };
          const cardArtist = ytmCardIsArtist(value) ? ytmRunsText(value.title?.runs) : null;
          for (const entry of value.contents || []) {
            const item = parseYtmItem(entry?.musicResponsiveListItemRenderer || {});
            if (!item) continue;
            if (!item.artist && cardArtist) {
              item.artist = cardArtist;
              item.channel = cardArtist;
            }
            cardRelated.push({ ...item, pickedFrom: "top-related" });
          }
        } else if (key === "musicShelfRenderer") {
          walk(value?.contents, ytmRunsText(value?.title?.runs));
        } else if (key === "musicResponsiveListItemRenderer") {
          const kind = ytmItemKind(value, shelfTitle);
          const item = kind ? parseYtmItem(value) : null;
          if (item) {
            const list = kind === "song" ? songsShelf : videosShelf;
            list.push({ ...item, pickedFrom: `${kind === "song" ? "songs" : "videos"}-shelf #${list.length + 1}` });
          }
        } else {
          walk(value, shelfTitle);
        }
      }
      return undefined;
    };
    walk(ytmSections(json));

    if (!songsShelf.length) {
      throw new Error(`no matching item in the YouTube Music Tracks shelf for "${query}"`);
    }
    const candidates = [
      ...(topCard?.id ? [topCard] : []),
      ...songsShelf,
      ...cardRelated,
    ];

    const seen = new Set();
    const playable = candidates
      .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
      .filter((c) => c.durationSec === null || c.durationSec <= MAX_DURATION_SECONDS)
      .map((candidate) => {
        let score = scoreSearchCandidate(query, candidate);
        if (score >= 0 && candidate.pickedFrom === "top-card") score += 0.15;
        return { candidate, score };
      })
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score);

    if (!playable.length) throw new Error(`no confidently matching YouTube Music Tracks item for "${query}"`);

    return playable.slice(0, 8).map(({ candidate }) => candidate);
  }

  async function getYoutubeSuggestions(query, signal) {
    try {
      const { data } = await http.get("https://suggestqueries.google.com/complete/search", {
        params: { client: "firefox", ds: "yt", q: query },
        timeout: 5000,
        signal,
      });
      return Array.isArray(data?.[1]) ? data[1].filter((x) => typeof x === "string" && x.trim()).slice(0, 4) : [];
    } catch {
      return [];
    }
  }

  async function searchYtMusicCandidates(query, signal) {
    const noiseRe = /\b(live|karaoke|instrumental|cover|sped up|slowed|reverb|nightcore|remix|8d)\b/i;
    const userWantsNoise = noiseRe.test(query);
    const suggestions = (await getYoutubeSuggestions(query, signal))
      .filter((s) => userWantsNoise || !noiseRe.test(s))
      .slice(0, 2);
    const queries = [...new Set([query, ...suggestions, `${query} lyrics`])].slice(0, 4);
    const unique = new Map();
    for (const q of queries) {
      try {
        const items = await searchYtMusic(q, signal);
        for (const item of items) if (!unique.has(item.id)) unique.set(item.id, { ...item, searchQuery: q });
      } catch (e) {
        logger.debug(`[play] YT Music candidate search skipped (${q}): ${e.message}`);
      }
    }
    for (const q of queries.slice(1, 3)) {
      try {
        const items = await searchYoutube(q, signal, true);
        for (const item of items) {
          if (item?.id && !unique.has(item.id)) {
            unique.set(item.id, {
              ...item,
              artist: item.channel || null,
              source: "youtube-search",
              pickedFrom: "YouTube suggestion search",
              searchQuery: q,
            });
          }
        }
      } catch (e) {
        logger.debug(`[play] YouTube suggestion search skipped (${q}): ${e.message}`);
      }
    }
    return [...unique.values()]
      .map((candidate) => ({
        candidate,
        score: Math.max(scoreSearchCandidate(query, candidate), scoreSearchCandidate(`${query} lyrics`, candidate)),
      }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.candidate);
  }

  async function azbryRequest(rawQuery, signal) {
    const { data: json } = await http.get(
      "https://api.azbry.com/api/download/ytplay2",
      {
        params: { q: rawQuery },
        timeout: PROVIDER_TIMEOUT,
        signal,
      },
    );

    if (!json?.status || !json?.result?.download) {
      throw new Error(json?.result?.message || json?.message || "no result");
    }

    const r = json.result;
    return {
      title: r.title || null,
      channel: r.channel || null,
      thumbnail: r.thumbnail || null,
      duration: r.duration || null,
      downloadUrl: r.download,
      format: r.format || "mp3",
    };
  }

  function azbryProvider(rawQuery, signal) {
    return withRetry((s) => azbryRequest(rawQuery, s), signal);
  }

  function decryptSavetube(base64) {
    const raw = Buffer.from(base64, "base64");
    const iv = raw.subarray(0, 16);
    const encrypted = raw.subarray(16);
    const key = Buffer.from(SAVETUBE_AES_KEY, "hex");
    const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString("utf8"));
  }

  async function savetubeRequest(videoUrl, signal, quality = "128") {
    const { data: cdnData } = await http.get(
      "https://media.savetube.vip/api/random-cdn",
      { timeout: SEARCH_TIMEOUT, signal },
    );
    const cdn = cdnData?.cdn;
    if (!cdn) throw new Error("no CDN available");

    const { data: infoRes } = await http.post(
      `https://${cdn}/v2/info`,
      { url: videoUrl },
      { timeout: PROVIDER_TIMEOUT, signal },
    );
    if (!infoRes?.status) throw new Error(infoRes?.message || "failed to fetch info");

    const info = decryptSavetube(infoRes.data);

    const { data: dl } = await http.post(
      `https://${cdn}/download`,
      { downloadType: "audio", quality, key: info.key },
      { timeout: PROVIDER_TIMEOUT, signal },
    );

    const downloadUrl = dl?.data?.downloadUrl;
    if (!downloadUrl) throw new Error("no download URL returned");

    return {
      title: info.title || null,
      thumbnail: info.thumbnail || null,
      duration: info.durationLabel || null,
      downloadUrl,
      format: "mp3",
    };
  }

  function savetubeProvider(videoUrl, signal) {
    return withRetry((s) => savetubeRequest(videoUrl, s), signal);
  }

  async function ytmp3ingRequest(videoUrl, signal) {
    const homeRes = await http.get("https://ytmp3.ing/", {
      timeout: SEARCH_TIMEOUT,
      signal,
      validateStatus: () => true,
    });
    if (homeRes.status !== 200) {
      throw new Error(`homepage returned status ${homeRes.status}`);
    }

    const cookie = (homeRes.headers["set-cookie"] || []).join("; ");
    const csrf = homeRes.data.match(/value="([^"]+)"/)?.[1];
    if (!csrf) throw new Error("failed to get CSRF token");

    const boundary = "----WebKitFormBoundaryAzbry";
    const body = `${boundary}\r\nContent-Disposition: form-data; name="url"\r\n\r\n${videoUrl}\r\n${boundary}--\r\n`;

    const audioRes = await http.post("https://ytmp3.ing/audio", body, {
      headers: {
        "content-type": `multipart/form-data; boundary=${boundary}`,
        "x-csrftoken": csrf,
        cookie,
      },
      timeout: PROVIDER_TIMEOUT,
      signal,
      validateStatus: () => true,
    });

    if (audioRes.status !== 200) {
      throw new Error(`/audio endpoint status ${audioRes.status}`);
    }

    const res = audioRes.data;
    if (!res?.url) throw new Error("no result returned");
    const downloadUrl = Buffer.from(res.url, "base64").toString("utf-8");

    return {
      title: res.filename || null,
      downloadUrl,
      format: "mp3",
    };
  }

  function ytmp3ingProvider(videoUrl, signal) {
    return withRetry((s) => ytmp3ingRequest(videoUrl, s), signal);
  }

  async function raceProviders(tasks) {
    if (!tasks.length) throw new Error("no providers available");

    const controllers = tasks.map((task) => task.controller || new AbortController());
    const errors = [];
    let settledIndex = -1;

    const attempts = tasks.map((task, i) =>
      task
        .fn(controllers[i].signal)
        .then((result) => {
          if (!result?.downloadUrl) throw new Error("empty download URL");
          if (settledIndex === -1) {
            settledIndex = i;
            controllers.forEach((c, j) => {
              if (j !== i) c.abort();
            });
          }
          return { provider: task.name, ...result };
        })
        .catch((err) => {
          errors.push(`${task.name}: ${err.message}`);
          throw err;
        }),
    );

    try {
      return await Promise.any(attempts);
    } catch {
      throw new Error(`All providers failed:\n- ${errors.join("\n- ")}`);
    }
  }

  function toSeconds(value) {
    if (value == null) return null;
    if (typeof value === "number") return Number.isFinite(value) ? Math.round(value) : null;
    const text = String(value).trim();
    if (text.includes(":")) return durationToSeconds(text);
    const n = Number(text);
    return Number.isFinite(n) ? Math.round(n) : null;
  }

  function cleanTrackText(text) {
    return (text || "")
      .replace(/\s*\|.*$/, "")
      .replace(/\(.*?\)|\[.*?\]|【.*?】/g, " ")
      .replace(/\b(official|lyrics?|lyric video|music video|video|audio|mv|hd|4k|visualizer)\b/gi, " ")
      .replace(/\s+(?:feat|ft)\.?\s.*$/i, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function guessArtistAndTrack(rawTitle, channel) {
    const cleanedTitle = cleanTrackText(rawTitle);
    const cleanChannel = (channel || "")
      .replace(/\s*-\s*Topic$/i, "")
      .replace(/VEVO$/i, "")
      .replace(/\s*official$/i, "")
      .trim();

    const m = cleanedTitle.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m) return { artist: m[1].trim(), track: m[2].trim() };
    return { artist: cleanChannel === "-" ? "" : cleanChannel, track: cleanedTitle };
  }

  function lyricsHaveContent(item) {
    return !!item && !item.instrumental && !!(item.syncedLyrics || item.plainLyrics);
  }

  function lyricsCoreTitle(value) {
    return normalizeForMatch(
      String(value || "")
        .replace(/[\(\[]\s*(?:feat\.?|ft\.?|featuring|with)\b[^)\]]*[)\]]/gi, " ")
        .replace(/\s+\b(?:feat\.?|ft\.?|featuring)\b.*$/i, " ")
        .replace(/\s+-\s+(?:remaster(?:ed)?|live|acoustic|radio edit|extended mix).*$/i, " ")
    );
  }

  function splitArtistTokens(value) {
    return normalizeForMatch(value)
      .split(/[,/&+]|\b(?:feat\.?|ft\.?|featuring|with|and|x)\b/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function lyricsArtistMatches(target, candidate) {
    const a = normalizeForMatch(target);
    const b = normalizeForMatch(candidate);
    if (!a) return true;
    if (!b) return false;
    if (a === b) return true;
    const left = splitArtistTokens(target);
    const right = splitArtistTokens(candidate);
    return left.some((x) =>
      right.some((y) => x === y || (x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x))))
    );
  }

  function lyricsTitleMatches(target, candidate) {
    const a = normalizeForMatch(target);
    const b = normalizeForMatch(candidate);
    if (!a || !b) return false;
    return a === b || (!!lyricsCoreTitle(target) && lyricsCoreTitle(target) === lyricsCoreTitle(candidate));
  }

  function pickBestLyrics(list, durationSec, opts = {}) {
    const { track = null, artist = null, album = null } = opts;
    const candidates = (list || []).filter((item) => {
      if (!lyricsHaveContent(item) || item.instrumental) return false;
      const candidateTitle = item.trackName || item.name || "";
      const candidateArtist = item.artistName || "";
      if (track && !lyricsTitleMatches(track, candidateTitle)) return false;
      if (artist && !lyricsArtistMatches(artist, candidateArtist)) return false;
      if (durationSec) {
        if (typeof item.duration !== "number" || !Number.isFinite(item.duration)) return false;
        const toleranceSec = Number.isFinite(opts.toleranceSec) ? opts.toleranceSec : LYRICS_AUDIO_TOLERANCE;
        if (Math.abs(item.duration - durationSec) > toleranceSec) return false;
      }
      return true;
    });
    candidates.sort((a, b) => {
      const titleA = normalizeForMatch(a.trackName || a.name) === normalizeForMatch(track || "");
      const titleB = normalizeForMatch(b.trackName || b.name) === normalizeForMatch(track || "");
      if (titleA !== titleB) return titleA ? -1 : 1;
      const artistA = normalizeForMatch(a.artistName) === normalizeForMatch(artist || "");
      const artistB = normalizeForMatch(b.artistName) === normalizeForMatch(artist || "");
      if (artistA !== artistB) return artistA ? -1 : 1;
      const albumA = album && normalizeForMatch(a.albumName) === normalizeForMatch(album);
      const albumB = album && normalizeForMatch(b.albumName) === normalizeForMatch(album);
      if (albumA !== albumB) return albumA ? -1 : 1;
      const syncedDiff = Number(!!b.syncedLyrics) - Number(!!a.syncedLyrics);
      if (syncedDiff !== 0) return syncedDiff;
      const diffA = durationSec && typeof a.duration === "number" ? Math.abs(a.duration - durationSec) : 0;
      const diffB = durationSec && typeof b.duration === "number" ? Math.abs(b.duration - durationSec) : 0;
      return diffA - diffB;
    });
    return candidates[0] || null;
  }

  function syncedFitsAudio(synced, audioSec) {
    if (!synced || !audioSec) return true;
    const lines = parseLrc(synced);
    if (!lines.length) return true;
    const lastSec = Math.max(...lines.map((l) => l.timeStamp)) / 1000;
    if (lastSec > audioSec + LYRICS_END_SLACK_SECONDS) return false;
    if (audioSec >= 60 && lastSec < audioSec * 0.45) return false;
    return true;
  }

  function formatLrcTime(ms) {
    const totalCs = Math.round(ms / 10);
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs / 100);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(Math.floor(totalSec / 60))}:${pad(totalSec % 60)}.${pad(cs)}`;
  }

  function parseLrc(lrc) {
    const out = [];
    const offsetTags = [...String(lrc || "").matchAll(/^[ \t]*\[offset:[ \t]*([+-]?\d+)[ \t]*\][ \t]*\r?$/gim)];
    const offsetMs = offsetTags.length ? Number(offsetTags[offsetTags.length - 1][1]) : 0;
    for (const line of String(lrc || "").split(/\r?\n/)) {
      const stamps = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      if (!stamps.length) continue;
      const text = line.replace(/\[[^\]]*\]/g, "").trim();
      for (const m of stamps) {
        const frac = m[3] ? Number(m[3].padEnd(3, "0").slice(0, 3)) : 0;
        const base = (Number(m[1]) * 60 + Number(m[2])) * 1000 + frac;
        out.push({ text, timeStamp: Math.max(0, base + offsetMs) });
      }
    }
    return out.sort((a, b) => a.timeStamp - b.timeStamp);
  }

  async function fetchLrcLib({ title, channel, duration, artist: knownArtist, track: knownTrack, album, tolerance }) {
    try {
      const exact = !!(knownArtist && knownTrack);
      const guess = exact ? null : guessArtistAndTrack(title, channel);
      const artist = exact ? knownArtist : guess.artist;
      const track = exact ? knownTrack : guess.track;
      const durationSec = toSeconds(duration);
      const request = (p, params) =>
        http.get(`${LRCLIB_URL}/${p}`, {
          params,
          timeout: LYRICS_TIMEOUT,
          headers: { "user-agent": "play-bot (LrcLib client)" },
          validateStatus: (status) => status === 200 || status === 404,
        });

      const variants = [...new Set([track, cleanTrackText(track)].filter(Boolean))];
      let hit = null;

      for (const candidateTitle of variants) {
        const params = {
          track_name: candidateTitle,
          ...(artist ? { artist_name: artist } : {}),
          ...(exact && album ? { album_name: album } : {}),
          ...(durationSec ? { duration: durationSec } : {}),
        };
        try {
          const res = await request("search", params);
          if (res.status === 200 && Array.isArray(res.data)) {
            hit = pickBestLyrics(res.data, durationSec, {
              track: candidateTitle,
              artist,
              album: exact ? album : null,
              toleranceSec: tolerance ?? LYRICS_AUDIO_TOLERANCE,
            });
            if (hit) break;
          }
        } catch {}
      }

      if (!hit) {
        const qFallback = exact ? `${track} ${splitArtistTokens(artist)[0] || artist}`.trim() : cleanTrackText(title) || track;
        try {
          const res = await request("search", {
            q: qFallback,
            ...(durationSec ? { duration: durationSec } : {}),
          });
          if (res.status === 200 && Array.isArray(res.data)) {
            hit = pickBestLyrics(res.data, durationSec, {
              track,
              artist,
              toleranceSec: tolerance ?? LYRICS_AUDIO_TOLERANCE,
            });
          }
        } catch {}
      }

      if (!hit) return null;
      const synced = hit.syncedLyrics || null;
      const plain = hit.plainLyrics || (synced ? parseLrc(synced).map((line) => line.text).join("\n") : null);
      return { synced, plain, source: "LrcLib" };
    } catch (e) {
      logger.error("[lyricscode] lyrics lookup failed:", e.message);
      return null;
    }
  }

  function decodeXmlEntities(text) {
    return text.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => {
      const l = e.toLowerCase();
      if (l === "amp") return "&";
      if (l === "lt") return "<";
      if (l === "gt") return ">";
      if (l === "quot") return '"';
      if (l === "apos") return "'";
      const code = l[1] === "x" ? parseInt(l.slice(2), 16) : parseInt(l.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    });
  }

  function parseTtmlTime(value) {
    const t = String(value || "").trim();
    const num = (x) => (Number.isFinite(parseFloat(x)) ? parseFloat(x) : 0);
    const c1 = t.indexOf(":");
    if (c1 !== -1) {
      const c2 = t.lastIndexOf(":");
      return c1 === c2
        ? (parseInt(t.slice(0, c1), 10) || 0) * 60 + num(t.slice(c1 + 1))
        : (parseInt(t.slice(0, c1), 10) || 0) * 3600 +
            (parseInt(t.slice(c1 + 1, c2), 10) || 0) * 60 +
            num(t.slice(c2 + 1));
    }
    if (t.endsWith("ms")) return num(t) / 1000;
    const v = num(t.replace(/[smh]$/, ""));
    return t.endsWith("m") ? v * 60 : t.endsWith("h") ? v * 3600 : v;
  }

  function ttmlAttr(attrs, name) {
    const m = attrs.match(new RegExp(`(?:^|\\s)(?:[\\w-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
    return m ? (m[1] ?? m[2] ?? "") : "";
  }

  function ttmlToLyrics(ttml) {
    const offset = parseFloat((String(ttml).match(/lyricOffset\s*=\s*"([^"]*)"/) || [])[1]) || 0;
    const bodyAt = String(ttml).search(/<body[\s>]/i);
    const src = bodyAt >= 0 ? String(ttml).slice(bodyAt) : String(ttml);

    const lines = [];
    const plainParts = [];
    const tokenRe = /<(\/?)([A-Za-z][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
    let cur = null;

    const finish = () => {
      if (cur && !cur.skipAll) {
        const text = decodeXmlEntities(cur.text).replace(/\s+/g, " ").trim();
        if (text) {
          plainParts.push(text);
          const begin = cur.begin || cur.firstSpan;
          const endAttr = cur.end || cur.lastSpanEnd;
          if (begin) {
            const startMs = Math.max(0, Math.round((parseTtmlTime(begin) + offset) * 1000));
            const endMs = endAttr
              ? Math.max(startMs + 200, Math.round((parseTtmlTime(endAttr) + offset) * 1000))
              : null;
            const validSpans = cur.spans.length >= 2 ? cur.spans : null;
            lines.push({
              timeStamp: startMs,
              ...(endMs ? { endStamp: endMs } : {}),
              ...(validSpans ? { spans: validSpans } : {}),
              text,
            });
          }
        }
      }
      cur = null;
    };

    let m;
    while ((m = tokenRe.exec(src))) {
      if (m[5] !== undefined) {
        if (cur && cur.skipDepth === 0) {
          cur.text += m[5];
          if (cur.activeSpan) cur.activeSpan.text += m[5];
        }
        continue;
      }
      const closing = m[1] === "/";
      const name = m[2].replace(/^.*:/, "").toLowerCase();
      const attrs = m[3] || "";
      const selfClose = m[4] === "/";

      if (name === "p") {
        if (!closing) {
          finish();
          cur = {
            begin: ttmlAttr(attrs, "begin"),
            end: ttmlAttr(attrs, "end"),
            firstSpan: "",
            lastSpanEnd: "",
            text: "",
            spans: [],
            activeSpan: null,
            skipDepth: 0,
            skipAll: ttmlAttr(attrs, "role") === "x-bg",
          };
          if (selfClose) finish();
        } else {
          finish();
        }
        continue;
      }
      if (!cur) continue;

      if (name === "span") {
        if (!closing) {
          const spBegin = ttmlAttr(attrs, "begin");
          const spEnd = ttmlAttr(attrs, "end");
          if (!cur.firstSpan && spBegin) cur.firstSpan = spBegin;
          if (spEnd) cur.lastSpanEnd = spEnd;
          if (cur.skipDepth > 0) {
            if (!selfClose) cur.skipDepth++;
          } else if (["x-bg", "x-translation", "x-roman"].includes(ttmlAttr(attrs, "role"))) {
            if (!selfClose) cur.skipDepth = 1;
          } else if (spBegin && !selfClose) {
            const sMs = Math.max(0, Math.round((parseTtmlTime(spBegin) + offset) * 1000));
            const eMs = spEnd
              ? Math.max(sMs + 50, Math.round((parseTtmlTime(spEnd) + offset) * 1000))
              : sMs + 250;
            cur.activeSpan = { startMs: sMs, endMs: eMs, text: "" };
          }
        } else if (cur.skipDepth > 0) {
          cur.skipDepth--;
        } else if (cur.activeSpan) {
          const spText = decodeXmlEntities(cur.activeSpan.text);
          if (spText.trim()) {
            cur.spans.push({
              startMs: cur.activeSpan.startMs,
              endMs: cur.activeSpan.endMs,
              text: spText,
            });
          }
          cur.activeSpan = null;
        }
      } else if (name === "br" && cur.skipDepth === 0) {
        cur.text += " ";
        if (cur.activeSpan) cur.activeSpan.text += " ";
      }
    }
    finish();

    lines.sort((a, b) => a.timeStamp - b.timeStamp);
    return {
      synced: lines.length ? lines.map((l) => `[${formatLrcTime(l.timeStamp)}]${l.text}`).join("\n") : null,
      plain: plainParts.length ? plainParts.join("\n") : null,
      richLines: lines.length ? lines : null,
    };
  }

  function lrcToPlain(lrc) {
    return parseLrc(lrc).map((l) => l.text).join("\n");
  }

  async function lyricsApiGet(url, params) {
    const res = await http.get(url, {
      params,
      timeout: LYRICS_TIMEOUT,
      headers: { accept: "application/json", "user-agent": "play-bot (lyrics client)" },
      maxContentLength: 1024 * 1024,
      validateStatus: (status) => status >= 200 && status < 500,
    });
    if (res.status !== 200) return null;
    if (typeof res.data === "string") {
      try {
        return JSON.parse(res.data);
      } catch {
        return null;
      }
    }
    return res.data;
  }

  async function fetchBetterLyrics({ title, artist, durationSec, album }) {
    if (!title) return null;
    for (const alb of album ? [album, null] : [null]) {
      try {
        const data = await lyricsApiGet(BETTERLYRICS_URL, {
          s: title,
          a: artist || "",
          ...(durationSec ? { d: durationSec } : {}),
          ...(alb ? { al: alb } : {}),
        });
        if (data?.ttml) {
          const { synced, plain, richLines } = ttmlToLyrics(data.ttml);
          if (synced || plain) return { synced, plain, richLines, source: "BetterLyrics" };
        }
      } catch {}
    }
    return null;
  }

  function unisonResult(data) {
    const body = data?.data;
    const text = body?.lyrics;
    if (!data?.success || !text || !String(text).trim()) return null;
    const format = String(body.format || "").toLowerCase();
    if (format === "ttml") {
      const { synced, plain, richLines } = ttmlToLyrics(text);
      return synced || plain ? { synced, plain, richLines, source: "Unison" } : null;
    }
    if (format === "lrc" || /\[\d{1,2}:\d{2}/.test(text)) {
      const synced = parseLrc(text).length ? text : null;
      const plain = synced ? lrcToPlain(text) : String(text).trim();
      return { synced, plain, source: "Unison" };
    }
    return { synced: null, plain: String(text).trim(), source: "Unison" };
  }

  async function fetchUnison({ title, artist, durationSec, album, videoId }) {
    if (videoId) {
      try {
        const r = unisonResult(await lyricsApiGet(UNISON_URL, { v: videoId }));
        if (r) return r;
      } catch {}
    }
    if (title) {
      try {
        return unisonResult(
          await lyricsApiGet(UNISON_URL, {
            song: title,
            ...(artist ? { artist } : {}),
            ...(album ? { album } : {}),
            ...(durationSec ? { duration: durationSec } : {}),
          }),
        );
      } catch {}
    }
    return null;
  }

  async function fetchLyrics(ctx) {
    try {
      const { title, channel, duration, artist: knownArtist, track: knownTrack, album, artists, videoId, audioSec } = ctx;
      const exact = !!(knownArtist && knownTrack);
      const guess = exact ? null : guessArtistAndTrack(title, channel);
      const shared = {
        title: exact ? knownTrack : guess.track,
        artist: exact ? artists || knownArtist : guess.artist,
        durationSec: audioSec || toSeconds(duration),
        album: exact ? album : null,
        videoId: videoId || null,
      };

      const providers = [
        () => fetchBetterLyrics(shared),
        () => fetchUnison(shared),
        () => fetchLrcLib(audioSec ? { ...ctx, duration: audioSec, tolerance: LYRICS_AUDIO_TOLERANCE } : ctx),
      ];

      const results = await Promise.all(
        providers.map(async (fetchProvider) => {
          try {
            return await Promise.race([
              fetchProvider(),
              sleep(LYRICS_PROVIDER_TIMEOUT).then(() => null),
            ]);
          } catch {
            return null;
          }
        })
      );

      const syncedMatch = results.find((result) => result?.synced && syncedFitsAudio(result.synced, audioSec));
      if (syncedMatch) return syncedMatch;

      const plainMatch = results.find((result) => result?.plain);
      return plainMatch ? { ...plainMatch, synced: null } : null;
    } catch (e) {
      logger.error("[lyricscode] lyrics lookup failed:", e.message);
      return null;
    }
  }

  function lyricsContextForCandidate(candidate) {
    const rawTitle = cleanTrackText(candidate.title || "");
    const isYoutubeVideo = candidate.source === "youtube-search";
    const channel = isYoutubeVideo ? "-" : candidate.channel || candidate.artist || "-";
    const suffix = ` - ${candidate.channel || ""}`;
    const trackTitle =
      isYoutubeVideo && candidate.channel && rawTitle.toLowerCase().endsWith(suffix.toLowerCase())
        ? rawTitle.slice(0, -suffix.length).trim()
        : rawTitle;
    return {
      title: trackTitle,
      channel,
      artist: isYoutubeVideo ? null : candidate.artist || null,
      track: isYoutubeVideo ? null : trackTitle || null,
      album: isYoutubeVideo ? null : candidate.album || null,
      artists: isYoutubeVideo ? null : candidate.channel || candidate.artist || null,
      videoId: candidate.id || null,
      duration: candidate.duration || null,
    };
  }

  function normalizeChosenCandidate(candidate) {
    if (!candidate || candidate.source !== "youtube-search") return candidate;
    const context = lyricsContextForCandidate(candidate);
    return {
      ...candidate,
      title: context.title,
      uploader: candidate.channel || candidate.uploader || null,
      channel: null,
      artist: null,
      album: null,
    };
  }

  const NON_LATIN_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]/;
  const hasNonLatinScript = (text) => NON_LATIN_RE.test(String(text || ""));

  async function findBestCandidateWithLyrics(candidates, maxConcurrent = 3, query = "") {
    const queue = (candidates || []).slice(0, 8);
    if (!queue.length) return { candidate: null, lyrics: null };
    const preferLatin = !hasNonLatinScript(query);
    const results = new Array(queue.length);
    let cursor = 0;
    const worker = async () => {
      while (cursor < queue.length) {
        const index = cursor++;
        const candidate = queue[index];
        try {
          const lyrics = await fetchLyrics(lyricsContextForCandidate(candidate));
          results[index] = { candidate, lyrics };
        } catch {
          results[index] = { candidate, lyrics: null };
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(maxConcurrent, queue.length) }, worker));
    const withLyrics = results
      .map((x, index) => ({ ...x, index }))
      .filter((x) => x.lyrics && (x.lyrics.synced || x.lyrics.plain))
      .sort((a, b) => {
        const syncDiff = Number(!!b.lyrics.synced) - Number(!!a.lyrics.synced);
        if (syncDiff !== 0) return syncDiff;
        if (preferLatin) {
          const aLatin = !hasNonLatinScript(a.lyrics.synced || a.lyrics.plain);
          const bLatin = !hasNonLatinScript(b.lyrics.synced || b.lyrics.plain);
          if (aLatin !== bLatin) return bLatin ? 1 : -1;
        }
        return a.index - b.index;
      });
    if (withLyrics.length) {
      return { candidate: normalizeChosenCandidate(withLyrics[0].candidate), lyrics: withLyrics[0].lyrics };
    }
    return { candidate: normalizeChosenCandidate(results[0]?.candidate || queue[0]), lyrics: null };
  }

  function mp3DurationSeconds(buf) {
    try {
      let pos = 0;
      if (buf.length > 10 && buf.toString("latin1", 0, 3) === "ID3") {
        pos = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f));
      }
      const limit = Math.min(buf.length - 4, pos + 65536);
      for (; pos < limit; pos++) {
        if (buf[pos] !== 0xff || (buf[pos + 1] & 0xe0) !== 0xe0) continue;
        const verBits = (buf[pos + 1] >> 3) & 3;
        const layer = (buf[pos + 1] >> 1) & 3;
        const brIdx = buf[pos + 2] >> 4;
        const srIdx = (buf[pos + 2] >> 2) & 3;
        if (verBits === 1 || layer !== 1 || brIdx === 0 || brIdx === 15 || srIdx === 3) continue;
        const mpeg1 = verBits === 3;
        const bitrate =
          (mpeg1
            ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
            : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[brIdx] * 1000;
        const sampleRate = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }[verBits][srIdx];
        const spf = mpeg1 ? 1152 : 576;
        const mono = ((buf[pos + 3] >> 6) & 3) === 3;
        const tagAt = pos + 4 + (mpeg1 ? (mono ? 17 : 32) : mono ? 9 : 17);
        const marker = buf.toString("latin1", tagAt, tagAt + 4);
        if ((marker === "Xing" || marker === "Info") && buf.readUInt32BE(tagAt + 4) & 1) {
          return (buf.readUInt32BE(tagAt + 8) * spf) / sampleRate;
        }
        return ((buf.length - pos) * 8) / bitrate;
      }
    } catch {}
    return null;
  }

  async function downloadBuffer(url, signal, timeout = DOWNLOAD_TIMEOUT) {
    const res = await http.get(url, {
      responseType: "arraybuffer",
      timeout,
      maxContentLength: 50 * 1024 * 1024,
      signal,
    });
    const contentType = String(res.headers?.["content-type"] || "").toLowerCase();
    if (contentType.includes("text/html")) {
      throw new Error("provider returned HTML instead of audio");
    }
    const buf = Buffer.from(res.data);
    if (!buf.length) throw new Error("downloaded audio is empty");
    return buf;
  }

  async function resolveSource(input) {
    const isUrl = YT_URL_RE.test(input);
    let found = null;
    let selectedLyrics = null;
    let ytmError = null;

    if (!isUrl) {
      try {
        const candidates = await withRetry((signal) => searchYtMusicCandidates(input, signal), undefined, 1);
        if (candidates.length) {
          const picked = await findBestCandidateWithLyrics(candidates, 3, input);
          found = picked.candidate;
          selectedLyrics = picked.lyrics;
        }
      } catch (e) {
        logger.error("[lyricscode] YouTube Music search failed:", e.message);
        ytmError = String(e.message || e).split("\n")[0].slice(0, 80);
      }
    } else {
      found = await searchYoutube(input);
    }
    if (!found && !isUrl) {
      try {
        found = await withRetry((signal) => searchYoutube(input, signal), undefined, 1);
      } catch {
        found = null;
      }
    }

    let result;
    let exactError = null;
    if (found?.url) {
      try {
        result = await raceProviders([
          { name: "savetube", fn: (signal) => savetubeProvider(found.url, signal) },
          { name: "ytmp3ing", fn: (signal) => ytmp3ingProvider(found.url, signal) },
        ]);
      } catch (err) {
        exactError = err;
        logger.error("[lyricscode] exact-video providers failed, trying azbry:", err.message);
      }
    }

    if (!result) {
      try {
        if (isUrl) {
          throw new Error("exact-video download providers failed");
        }
        const r = await azbryProvider(input);
        if (scoreSearchCandidate(input, r) < 0) {
          throw new Error(`result did not match requested song: ${r.title || "unknown"} - ${r.channel || "unknown"}`);
        }
        result = { provider: "azbry-verified", ...r };
        found = { ...r, source: "azbry-verified", id: null, pickedFrom: "verified azbry result" };
        selectedLyrics = null;
      } catch (err) {
        throw new Error(exactError ? `${exactError.message}\n- azbry: ${err.message}` : `azbry: ${err.message}`);
      }
    }

    return { found, result, selectedLyrics, ytmError };
  }

  function describeTrack(found, result) {
    const useFound = !!found;
    const sources = useFound ? [found, result] : [result];
    const pickMeta = (key) => sources.map((src) => src?.[key]).find(Boolean) || null;

    const title = pickMeta("title") || "Audio Track";
    let channel = pickMeta("channel") || "-";
    if (channel === "-") {
      const uploader = found?.uploader || found?.channel || result?.uploader || result?.channel || null;
      if (uploader) channel = String(uploader).trim();
    }
    const official = useFound && found?.source === "ytmusic";
    return {
      useFound,
      title,
      channel,
      official,
      thumbnailUrl: pickMeta("thumbnail"),
      durationText: pickMeta("duration"),
      officialSec: useFound ? toSeconds(found?.duration) : null,
    };
  }

  async function resolveLyrics({ found, result, useFound, audioBuffer, selectedLyrics }) {
    const { title, channel, official, durationText } = describeTrack(found, result);
    const audioSec = mp3DurationSeconds(audioBuffer);
    const candidateSec = toSeconds(durationText);
    const preflightMatchesAudio =
      !!selectedLyrics &&
      (!audioSec || !candidateSec || Math.abs(audioSec - candidateSec) <= LYRICS_AUDIO_TOLERANCE);

    let lyrics = preflightMatchesAudio
      ? selectedLyrics
      : await Promise.race([
          fetchLyrics({
            title,
            channel,
            artist: official ? found.artist || channel : channel !== "-" ? channel : null,
            track: official ? found.title : title,
            album: official ? found.album : null,
            artists: official ? found.channel || channel : channel !== "-" ? channel : null,
            videoId: useFound ? found?.id : null,
            duration: durationText,
            ...(audioSec ? { audioSec } : {}),
          }),
          sleep(25_000).then(() => null),
        ]);
    if (lyrics?.synced && !syncedFitsAudio(lyrics.synced, audioSec)) {
      lyrics = lyrics.plain ? { ...lyrics, synced: null } : null;
    }
    return { lyrics, audioSec, lyricsRematched: !!audioSec && !preflightMatchesAudio };
  }

  return {
    YT_URL_RE,
    resolveSource,
    describeTrack,
    resolveLyrics,
    fetchLyrics,
    downloadBuffer,
    parseLrc,
    fetchLrcLib,
    cleanTrackText,
    syncedFitsAudio,
    toSeconds,
    sleep,
  };
})();

class UserError extends Error {}

async function resolveTrack(query) {
  let source;
  try {
    source = await play.resolveSource(query);
  } catch (err) {
    throw new UserError(`Gagal mencari lagu:\n${err.message || err}`);
  }
  const { found, result, selectedLyrics } = source;
  const info = play.describeTrack(found, result);

  let audio;
  try {
    audio = await play.downloadBuffer(result.downloadUrl);
  } catch (err) {
    throw new UserError(`Gagal mengunduh audio (${result.provider}): ${err.message || err}`);
  }

  let { lyrics, audioSec } = await play.resolveLyrics({
    found,
    result,
    useFound: info.useFound,
    audioBuffer: audio,
    selectedLyrics,
  });
  const artist = info.official ? found.artist || info.channel : info.channel !== "-" ? info.channel : "";

  if (!lyrics?.synced) {
    const retry = await Promise.race([
      play.fetchLrcLib({
        title: play.cleanTrackText(info.title),
        channel: artist,
        duration: audioSec || info.durationText,
        tolerance: 8,
      }),
      play.sleep(LYRICS_LOOKUP_TIMEOUT).then(() => null),
    ]);
    if (retry?.synced && play.syncedFitsAudio(retry.synced, audioSec)) lyrics = retry;
  }
  if (!lyrics?.synced) {
    throw new UserError(`Lagu "${info.title}" ditemukan, tapi belum ada lirik tersinkronisasi untuk versi ini. Coba tambahkan nama artis.`);
  }

  const parsedLrc = Array.isArray(lyrics.richLines) && lyrics.richLines.length ? lyrics.richLines : play.parseLrc(lyrics.synced);
  return { title: info.title, artist, audio, audioSec, lyrics, parsedLrc };
}


async function extractIncomingAudio(m, client) {
  const candidates = [];
  if (m?.quoted) candidates.push(m.quoted);
  if (m) candidates.push(m);

  for (const target of candidates) {
    const msg = target.message || target.msg || {};
    const docMime = String(target.mimetype || target.msg?.mimetype || msg.documentMessage?.mimetype || "").toLowerCase();
    const docFile = String(target.fileName || target.msg?.fileName || msg.documentMessage?.fileName || "");
    const isAudio = Boolean(
      target.isAudio ||
        msg.audioMessage ||
        target.type === "audioMessage" ||
        ((target.isDocument || msg.documentMessage) &&
          (docMime.startsWith("audio/") || /\.(mp3|m4a|ogg|opus|wav|aac|flac|webm)$/i.test(docFile)))
    );
    if (!isAudio) continue;

    let buf = null;
    if (typeof target.download === "function") {
      buf = await target.download().catch(() => null);
    } else if (client?.downloadMediaMessage) {
      buf = await client.downloadMediaMessage(target.raw || target).catch(() => null);
      if (!buf) buf = await client.downloadMediaMessage(target).catch(() => null);
    }
    if (buf && buf.length > 512) {
      const mime =
        String(target.mimetype || target.msg?.mimetype || msg.audioMessage?.mimetype || docMime || "audio/mpeg").toLowerCase();
      let ext = "mp3";
      if (mime.includes("ogg") || mime.includes("opus")) ext = "ogg";
      else if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) ext = "m4a";
      else if (mime.includes("wav")) ext = "wav";
      else if (mime.includes("flac")) ext = "flac";
      else if (mime.includes("webm")) ext = "webm";
      else if (/\.(mp3|m4a|ogg|opus|wav|aac|flac|webm)$/i.test(docFile)) {
        ext = docFile.split(".").pop().toLowerCase();
      }
      return {
        buffer: buf,
        mime,
        ext,
        fileName: docFile || `audio.${ext}`,
      };
    }
  }
  return null;
}

async function probeAudioDurationSec(filePath) {
  return new Promise((resolve) => {
    const proc = spawn(FFMPEG_BIN, ["-hide_banner", "-i", filePath], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    const timer = setTimeout(() => {
      try { proc.kill("SIGKILL"); } catch {}
      resolve(null);
    }, 10000);
    timer.unref?.();
    proc.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
    });
    proc.on("error", () => {
      clearTimeout(timer);
      resolve(null);
    });
    proc.on("close", () => {
      clearTimeout(timer);
      const m = stderr.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/);
      if (!m) return resolve(null);
      const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
      resolve(Number.isFinite(sec) && sec > 0 ? sec : null);
    });
  });
}

async function transcribeClipWithGroq(audioPath, startSec, durationSec) {
  const groqKey = config.APIkey?.groq || process.env.GROQ_API_KEY || "";
  if (!groqKey) return null;

  const clipMp3 = getTempFile("lyricsmotion", "groq", "mp3");
  try {
    await new Promise((resolve, reject) => {
      const ff = spawn(
        FFMPEG_BIN,
        [
          "-hide_banner", "-loglevel", "error", "-y",
          "-i", audioPath,
          "-af", `atrim=start=${Math.max(0, startSec).toFixed(3)}:duration=${Math.max(1, durationSec).toFixed(3)},asetpts=PTS-STARTPTS`,
          "-ac", "1", "-ar", "16000", "-b:a", "64k",
          clipMp3,
        ],
        { stdio: ["ignore", "ignore", "pipe"] }
      );
      let errOut = "";
      ff.stderr.on("data", (d) => { errOut += d.toString(); });
      ff.on("error", reject);
      ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(errOut || `ffmpeg ${code}`))));
    });

    const clipBuf = await fs.promises.readFile(clipMp3);
    const fd = new FormData();
    fd.append("file", new Blob([clipBuf], { type: "audio/mpeg" }), "clip.mp3");
    fd.append("model", "whisper-large-v3");
    fd.append("response_format", "verbose_json");
    fd.append("timestamp_granularities[]", "word");
    fd.append("timestamp_granularities[]", "segment");

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}` },
      body: fd,
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data) return null;

    const baseMs = Math.round(Math.max(0, startSec) * 1000);
    const words = Array.isArray(data.words) ? data.words : [];
    const segments = Array.isArray(data.segments) ? data.segments : [];
    const richLines = [];

    if (segments.length) {
      for (const seg of segments) {
        const txt = String(seg.text || "").trim();
        if (!slug(txt)) continue;
        const sMs = baseMs + Math.max(0, Math.round(Number(seg.start || 0) * 1000));
        const eMs = baseMs + Math.max(sMs - baseMs + 250, Math.round(Number(seg.end || 0) * 1000));
        const segWords = words
          .filter((w) => {
            const ws = Number(w.start ?? -1);
            return ws >= Number(seg.start || 0) - 0.15 && ws <= Number(seg.end || 0) + 0.15 && String(w.word || "").trim();
          })
          .map((w) => ({
            startMs: baseMs + Math.max(0, Math.round(Number(w.start || 0) * 1000)),
            endMs: baseMs + Math.max(0, Math.round(Number(w.end || w.start || 0) * 1000)) + 40,
            text: `${String(w.word || "").trim()} `,
          }));
        richLines.push({
          timeStamp: sMs,
          endStamp: eMs,
          ...(segWords.length >= 2 ? { spans: segWords } : {}),
          text: txt,
        });
      }
    } else if (words.length) {
      for (let i = 0; i < words.length; i += 6) {
        const chunk = words.slice(i, i + 6);
        const txt = chunk.map((w) => String(w.word || "").trim()).filter(Boolean).join(" ");
        if (!slug(txt)) continue;
        const sMs = baseMs + Math.max(0, Math.round(Number(chunk[0].start || 0) * 1000));
        const eMs = baseMs + Math.max(sMs - baseMs + 250, Math.round(Number(chunk[chunk.length - 1].end || 0) * 1000));
        richLines.push({
          timeStamp: sMs,
          endStamp: eMs,
          spans: chunk.map((w) => ({
            startMs: baseMs + Math.max(0, Math.round(Number(w.start || 0) * 1000)),
            endMs: baseMs + Math.max(0, Math.round(Number(w.end || w.start || 0) * 1000)) + 40,
            text: `${String(w.word || "").trim()} `,
          })),
          text: txt,
        });
      }
    }

    return richLines.length ? { richLines, source: "Groq Whisper (Audio)" } : null;
  } catch (e) {
    console.warn("[lyricscode] Groq Whisper fallback gagal:", e?.message || e);
    return null;
  } finally {
    safeUnlink(clipMp3);
  }
}

async function resolveCustomAudioTrack({ audioBuffer, audioExt, query, startSec, endSec }) {
  const probePath = getTempFile("lyricsmotion", "probe", audioExt || "mp3");
  let audioSec = null;
  try {
    await fs.promises.writeFile(probePath, audioBuffer);
    audioSec = await probeAudioDurationSec(probePath);
  } finally {
    safeUnlink(probePath);
  }

  let title = String(query || "").trim();
  let artist = "";
  const dashSplit = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dashSplit) {
    artist = dashSplit[1].trim();
    title = dashSplit[2].trim();
  }

  let lyrics = null;
  if (query) {
    lyrics = await Promise.race([
      play.fetchLyrics({
        title: title || query,
        channel: artist || "-",
        artist: artist || null,
        track: title || query,
        duration: audioSec || null,
        ...(audioSec ? { audioSec } : {}),
      }),
      play.sleep(LYRICS_LOOKUP_TIMEOUT).then(() => null),
    ]);
    if (!lyrics?.synced) {
      const retry = await Promise.race([
        play.fetchLrcLib({
          title: play.cleanTrackText(title || query),
          channel: artist,
          duration: audioSec || null,
          tolerance: 12,
        }),
        play.sleep(LYRICS_LOOKUP_TIMEOUT).then(() => null),
      ]);
      if (retry?.synced) lyrics = retry;
    }
  }

  let parsedLrc =
    lyrics?.synced
      ? (Array.isArray(lyrics.richLines) && lyrics.richLines.length ? lyrics.richLines : play.parseLrc(lyrics.synced))
      : [];

  // Jika audio tanpa judul ATAU lirik tidak ketemu di database, otomatis transkripsi klip audio via Groq Whisper!
  if (!parsedLrc.length) {
    const effStart = startSec ?? 0;
    const effEnd = endSec ?? Math.min(audioSec || DEFAULT_CLIP_SECONDS, effStart + DEFAULT_CLIP_SECONDS);
    const effDur = Math.max(MIN_CLIP_SECONDS, Math.min(MAX_CLIP_SECONDS, effEnd - effStart));
    const tmpWhisper = getTempFile("lyricsmotion", "src", audioExt || "mp3");
    try {
      await fs.promises.writeFile(tmpWhisper, audioBuffer);
      const groqRes = await transcribeClipWithGroq(tmpWhisper, effStart, effDur);
      if (groqRes?.richLines?.length) {
        parsedLrc = groqRes.richLines;
        lyrics = { synced: "whisper", source: groqRes.source };
      }
    } finally {
      safeUnlink(tmpWhisper);
    }
  }

  if (!parsedLrc.length) {
    throw new UserError(
      query
        ? `Lirik tersinkronisasi untuk "${query}" tidak ditemukan. Coba sertakan nama artis (mis. \`nina - feast\`).`
        : "Sertakan judul lagu saat reply audio (mis. `.lyricscode nina feast 0:00-0:30`), karena transkripsi otomatis belum aktif."
    );
  }

  return {
    title: title || "Custom Audio",
    artist,
    audio: audioBuffer,
    audioExt: audioExt || "mp3",
    audioSec,
    lyrics,
    parsedLrc,
  };
}

async function handler(m, { sock, conn, text, prefix, usedPrefix, command, reply }) {
  const client = sock || conn;
  const sendReply = reply || ((t) => m.reply(t));
  const p = prefix || usedPrefix || m.prefix || ".";
  const cmd = command || "lyricscode";
  let raw = String(text ?? m.text ?? "").trim();

  const incomingAudio = await extractIncomingAudio(m, client);

  if (!raw && !incomingAudio) {
    return sendReply(
      `📦 *ʟʏʀɪᴄsᴄᴏᴅᴇ ᴍᴏᴛɪᴏɴ (60 FPS)* 🎤\n\n` +
        `> *Mode Judul Lagu:*\n` +
        `• \`${p}${cmd} <judul lagu> [mm:ss-mm:ss]\`\n` +
        `• \`${p}${cmd} <judul lagu> | <mm:ss - mm:ss>\`\n\n` +
        `> *Mode Audio / VN:*\n` +
        `• Reply/kirim audio atau VN dengan \`${p}${cmd} <judul lagu> [0:00-0:30]\`\n` +
        `• Atau tempel URL audio langsung: \`${p}${cmd} <judul> <url_audio> [0:00-0:30]\`\n\n` +
        `*ᴄᴏɴᴛᴏʜ:*\n` +
        `> \`${p}${cmd} nina feast 0:00-0:30\`\n` +
        `> \`${p}${cmd} about you the 1975\` _(otomatis 30 detik)_\n\n` +
        `_Durasi klip: ${MIN_CLIP_SECONDS}-${MAX_CLIP_SECONDS} detik • Opsi: \`--no-blur\`, \`--offset -0.3\`_`
    );
  }

  let blur = String(process.env.LYRICS_MOTION_BLUR || "").toLowerCase() !== "off";
  if (/(?:^|\s)--no-blur(?=\s|$)/i.test(raw)) {
    blur = false;
    raw = raw.replace(/(?:^|\s)--no-blur(?=\s|$)/gi, " ").trim();
  }
  let offsetSec = 0;
  const offsetMatch = raw.match(/(?:^|\s)--offset[=\s]+([+-]?\d+(?:\.\d+)?)(?=\s|$)/i);
  if (offsetMatch) {
    offsetSec = clamp(Number(offsetMatch[1]) || 0, -5, 5);
    raw = raw.replace(offsetMatch[0], " ").trim();
  }

  // Ambil URL audio langsung (bukan link YouTube) jika ditempel di teks
  let directAudioUrl = "";
  const anyUrlMatch = raw.match(/https?:\/\/[^\s|]+/i);
  if (anyUrlMatch && !play.YT_URL_RE.test(anyUrlMatch[0])) {
    directAudioUrl = anyUrlMatch[0];
    raw = raw.replace(anyUrlMatch[0], " ").trim();
  }

  // Dukung format lama dengan "|" (mis. "rockabye | 00:56 - 01:16") maupun format spasi
  const normalizedInput = raw.replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim();
  const { query, start, end } = motion.parseClipRange(normalizedInput);

  if (!query && !incomingAudio && !directAudioUrl) {
    return sendReply(
      `❌ Judul lagu kosong!\n\nContoh:\n> \`${p}${cmd} nina feast 0:00-0:30\`\nAtau reply file audio/VN dengan perintah tersebut.`
    );
  }

  if (start !== null) {
    const lengthError = motion.checkClipLength(start, end);
    if (lengthError) {
      return sendReply(`❌ ${lengthError}`);
    }
  }

  await m.react?.("⏱️").catch(() => {});
  const isCustomAudio = Boolean(incomingAudio || directAudioUrl);
  await sendReply(
    isCustomAudio
      ? "⏳ Sedang memproses audio kamu, menyinkronkan lirik & render video 60 FPS..."
      : "⏳ Sedang mencari lagu, sinkronisasi lirik & render video 60 FPS..."
  );

  let audioPath = getTempFile("lyricsmotion", "audio", incomingAudio?.ext || "mp3");
  const outPath = getTempFile("lyricsmotion", "video", "mp4");

  try {
    let track;
    if (incomingAudio) {
      track = await resolveCustomAudioTrack({
        audioBuffer: incomingAudio.buffer,
        audioExt: incomingAudio.ext,
        query,
        startSec: start,
        endSec: end,
      });
    } else if (directAudioUrl) {
      const dlBuf = await play.downloadBuffer(directAudioUrl);
      const urlExt = (directAudioUrl.match(/\.(mp3|m4a|ogg|opus|wav|aac|flac|webm)(?:\?|$)/i)?.[1] || "mp3").toLowerCase();
      audioPath = getTempFile("lyricsmotion", "audio", urlExt);
      track = await resolveCustomAudioTrack({
        audioBuffer: dlBuf,
        audioExt: urlExt,
        query,
        startSec: start,
        endSec: end,
      });
    } else {
      track = await resolveTrack(query);
    }

    let clipStart = start;
    let clipEnd = end;
    if (clipStart === null) {
      const first = track.parsedLrc.find((line) => /[\p{L}\p{N}]/u.test(line.text));
      clipStart = Math.max(0, Math.floor((first ? first.timeStamp : 0) / 1000 - 0.5));
      if (track.audioSec) {
        const maxAutoStart = Math.max(0, Math.floor(track.audioSec) - DEFAULT_CLIP_SECONDS);
        clipStart = Math.min(clipStart, maxAutoStart);
      }
      clipEnd = clipStart + DEFAULT_CLIP_SECONDS;
    }
    if (track.audioSec) {
      if (clipStart >= track.audioSec - motion.MIN_CLIP_SECONDS) {
        throw new UserError(`Waktu mulai melewati akhir lagu (durasi lagu ${motion.formatClock(track.audioSec)}).`);
      }
      clipEnd = Math.min(clipEnd, Math.floor(track.audioSec));
    }
    const lengthError = motion.checkClipLength(clipStart, clipEnd);
    if (lengthError) throw new UserError(lengthError);

    let lyrics = motion.selectLyricLines(track.parsedLrc, clipStart, clipEnd, offsetSec);
    if (!lyrics.length) {
      const hasText = (line) => /[\p{L}\p{N}]/u.test(line.text);
      const next =
        track.parsedLrc.find((line) => hasText(line) && (line.timeStamp / 1000 + offsetSec) >= clipStart) ||
        track.parsedLrc.find(hasText);
      if (next) {
        const length = clipEnd - clipStart;
        clipStart = Math.max(0, Math.floor((next.timeStamp / 1000 + offsetSec) - 0.5));
        clipEnd = clipStart + length;
        if (track.audioSec) clipEnd = Math.min(clipEnd, Math.floor(track.audioSec));
        if (clipEnd - clipStart < motion.MIN_CLIP_SECONDS) clipStart = Math.max(0, clipEnd - length);
        lyrics = motion.selectLyricLines(track.parsedLrc, clipStart, clipEnd, offsetSec);
      }
    }
    if (!lyrics.length) {
      throw new UserError("Tidak ada baris lirik yang bisa ditampilkan pada rentang waktu tersebut.");
    }

    const duration = clipEnd - clipStart;
    const script = motion.buildScript({
      lyrics,
      title: track.title,
      artist: track.artist,
      durationSec: duration,
    });

    await fs.promises.writeFile(audioPath, track.audio);
    await motion.renderLyricsVideo({
      createCanvas,
      audioPath,
      outputPath: outPath,
      startSec: clipStart,
      durationSec: duration,
      script,
      blur,
    });

    const videoBuffer = await fs.promises.readFile(outPath);
    const safeName = (slug(track.title) || "lyricsmotion").replace(/\s+/g, "-").slice(0, 48);
    const caption =
      `🎤 *ʟʏʀɪᴄs ᴍᴏᴛɪᴏɴ*\n\n` +
      `> Title: ${track.title}\n` +
      `> Artist: ${track.artist || "-"}\n` +
      `> Clip: ${motion.formatClock(clipStart)} - ${motion.formatClock(clipEnd)} (${Math.round(duration)}s • ${FPS} FPS)\n` +
      `> Lyrics: ${track.lyrics.source || "synced"}`;

    const videoPayload = {
      video: videoBuffer,
      mimetype: "video/mp4",
      fileName: `${safeName}.mp4`,
      caption,
    };
    const sentVid = await client
      .sendMessage(m.chat, videoPayload, {
        quoted: m,
        ...(m.expiration ? { ephemeralExpiration: m.expiration } : {}),
      })
      .catch(() => null);
    if (!sentVid) {
      await client.sendMessage(m.chat, videoPayload);
    }
    await m.react?.("✅").catch(() => {});
  } catch (err) {
    console.error("[lyricscode] Error:", err);
    await m.react?.("❌").catch(() => {});
    const message = err instanceof UserError ? err.message : (err?.message || String(err));
    return sendReply(`❌ *ᴀᴅᴜʜ, ɢᴀɢᴀʟ*\n\n> ${message}`);
  } finally {
    safeUnlink(audioPath);
    safeUnlink(outPath);
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };
