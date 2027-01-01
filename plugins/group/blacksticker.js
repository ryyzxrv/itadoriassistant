/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 * Original Plugin: blacksticker (Creator: JoooTzyh)
 * Adapted & integrated for Itadori Assistant (ESM + auto-delete guard)
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { downloadContentFromMessage } from "@rexxhayanasidev/elaina-baileys";
import { getDatabase } from "../../src/lib/data/database.js";
import {
  getAntiConfig,
  handleAntiActionSubcommand,
  formatAntiActionStatus,
  formatAntiActionGuide,
  executeAntiAction,
} from "../../src/lib/features/group/anti-action.js";

const DB_FILE = path.resolve(process.cwd(), "database", "blacklist_sticker.json");

const UNBL_CMDS = new Set([
  "whitesticker",
  "unblstik",
  "unblsticker",
  "unblackliststiker",
  "delblstik",
  "unblacksticker",
]);

const LIST_CMDS = new Set(["listblstik", "listblsticker"]);

const pluginConfig = {
  name: "blstik",
  alias: [
    "blacksticker",
    "whitesticker",
    "unblstik",
    "unblsticker",
    "unblackliststiker",
    "delblstik",
    "unblacksticker",
    "listblstik",
    "listblsticker",
    "blackliststiker",
    "blsticker",
  ],
  category: "group",
  description: "Blacklist / whitelist stiker tertentu di grup (hapus otomatis)",
  usage: ".blstik <reply stiker> | .unblstik <reply stiker/nomor> | .listblstik",
  example: ".blstik",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  isBotAdmin: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

let _dbCache = null;
let _dbMtime = 0;

function normalizeSha256(val) {
  if (!val) return null;
  try {
    let buf;
    if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
      buf = Buffer.from(val);
    } else if (Array.isArray(val)) {
      buf = Buffer.from(val);
    } else if (typeof val === "object" && val.type === "Buffer" && Array.isArray(val.data)) {
      buf = Buffer.from(val.data);
    } else if (
      typeof val === "object" &&
      Object.keys(val).length > 0 &&
      Object.values(val).every((v) => typeof v === "number")
    ) {
      buf = Buffer.from(Object.values(val));
    } else if (typeof val === "string") {
      const s = val.trim();
      if (!s) return null;
      if (/^[a-f\d]{64}$/i.test(s)) {
        buf = Buffer.from(s, "hex");
      } else {
        buf = Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
      }
    } else {
      return null;
    }
    return buf.length === 32 ? buf.toString("base64") : null;
  } catch {
    return null;
  }
}

function loadBlacklist(force = false) {
  if (!fs.existsSync(DB_FILE)) {
    _dbCache = [];
    _dbMtime = 0;
    return [];
  }
  const st = fs.statSync(DB_FILE);
  if (!force && _dbCache && st.mtimeMs === _dbMtime) {
    return _dbCache;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  let list = [];
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (parsed && typeof parsed === "object") {
    const shaArr = Array.isArray(parsed.sha256)
      ? parsed.sha256
      : Array.isArray(parsed.stickers)
        ? parsed.stickers
        : [];
    const visArr = Array.isArray(parsed.visual) ? parsed.visual : [];
    const len = Math.max(shaArr.length, visArr.length);
    list = Array.from({ length: len }, (_, idx) => {
      const item = shaArr[idx];
      if (item && typeof item === "object") {
        return {
          ...item,
          sha256: normalizeSha256(item.sha256) || item.sha256 || null,
          visual: item.visual || visArr[idx] || null,
        };
      }
      return {
        sha256: normalizeSha256(item) || item || null,
        visual: visArr[idx] || null,
        addedBy: "Admin",
        date: "",
      };
    });
  }
  _dbCache = list;
  _dbMtime = st.mtimeMs;
  return list;
}

function saveBlacklist(list) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const normalized = list.map((item, idx) => ({
    id: idx + 1,
    groupJid: item.groupJid || null,
    sha256: normalizeSha256(item.sha256) || item.sha256 || null,
    visual: item.visual || null,
    addedBy: item.addedBy || "Admin",
    date: item.date || "",
  }));
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(normalized, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
  _dbCache = normalized;
  try {
    _dbMtime = fs.statSync(DB_FILE).mtimeMs;
  } catch {}
}

function findStickerNode(obj, depth = 0, seen = new Set()) {
  if (!obj || typeof obj !== "object" || depth > 10 || seen.has(obj)) return null;
  if (Buffer.isBuffer(obj) || obj instanceof Uint8Array) return null;
  seen.add(obj);

  if (obj.audioStickerMessage?.message?.stickerMessage) {
    return obj.audioStickerMessage.message.stickerMessage;
  }
  if (obj.stickerMessage && typeof obj.stickerMessage === "object") {
    return obj.stickerMessage;
  }
  if (obj.fileSha256 && (obj.mimetype || obj.fileLength || obj.fileEncSha256)) {
    return obj;
  }

  for (const val of Object.values(obj)) {
    const found = findStickerNode(val, depth + 1, seen);
    if (found) return found;
  }
  return null;
}

async function downloadStickerBuffer(target, m, stickerNode) {
  const dlFn =
    typeof target?.download === "function"
      ? target.download.bind(target)
      : typeof m?.quoted?.download === "function"
        ? m.quoted.download.bind(m.quoted)
        : null;

  if (dlFn) {
    try {
      const buf = await dlFn();
      if (Buffer.isBuffer(buf) && buf.length) return buf;
      if (buf instanceof Uint8Array && buf.length) return Buffer.from(buf);
    } catch (e) {
      console.warn("[BLSTIK DOWNLOAD SERIALIZER]", e?.message || e);
    }
  }

  if (stickerNode) {
    try {
      const stream = await downloadContentFromMessage(stickerNode, "sticker");
      const chunks = [];
      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
      }
      const buf = Buffer.concat(chunks);
      if (buf.length) return buf;
    } catch (e) {
      console.warn("[BLSTIK DOWNLOAD BAILEYS]", e?.message || e);
    }
  }
  return null;
}

async function computeVisualHash(buf) {
  try {
    const raw = await sharp(buf, { animated: false, page: 0 })
      .resize(16, 16, { fit: "fill" })
      .grayscale()
      .raw()
      .toBuffer();
    return crypto.createHash("sha256").update(raw).digest("hex");
  } catch {
    return null;
  }
}

/**
 * Guard otomatis di grup: menghapus stiker yang masuk daftar hitam.
 */
async function checkBlackSticker(m, sock) {
  if (!m?.isGroup || m.fromMe || m.isAdmin || m.isOwner) return false;

  const isSticker =
    m.isSticker ||
    m.type === "stickerMessage" ||
    Boolean(m.message?.stickerMessage) ||
    Boolean(m.message?.audioStickerMessage?.message?.stickerMessage);
  if (!isSticker) return false;

  let list;
  try {
    list = loadBlacklist();
  } catch {
    return false;
  }
  if (!list.length) return false;

  // Cocokkan entri milik grup ini atau entri global (tanpa groupJid)
  const scoped = list.filter((e) => !e.groupJid || e.groupJid === m.chat);
  if (!scoped.length) return false;

  const stickerNode = findStickerNode(m.message) || findStickerNode(m.msg);
  const rawSha = stickerNode?.fileSha256 || m.msg?.fileSha256 || null;
  const sha = normalizeSha256(rawSha);

  let matched = false;
  if (sha) {
    matched = scoped.some((e) => e.sha256 && normalizeSha256(e.sha256) === sha);
  }

  // Jika belum cocok via SHA-256 tapi ada entri visual hash, cek visual hash (menangkap stiker re-save)
  if (!matched && scoped.some((e) => Boolean(e.visual))) {
    const buf = await downloadStickerBuffer(m, m, stickerNode);
    if (buf && buf.length) {
      const fileSha = sha || crypto.createHash("sha256").update(buf).digest("base64");
      const visual = await computeVisualHash(buf);
      matched = scoped.some(
        (e) =>
          (fileSha && e.sha256 && normalizeSha256(e.sha256) === fileSha) ||
          (visual && e.visual && e.visual === visual)
      );
    }
  }

  if (!matched) return false;

  const db = getDatabase();
  return executeAntiAction({
    sock,
    db,
    chatId: m.chat,
    m,
    sender: m.sender,
    participants: m.groupMembers || [],
    featureKey: "blacksticker",
    label: "Blacklist Stiker",
    reason: "mengirim stiker terlarang",
  });
}

async function handler(m, { command, prefix }) {
  const p = prefix || m.prefix || ".";
  const chatJid = m.chat || m.key?.remoteJid || "";
  if (!chatJid.endsWith("@g.us")) {
    return m.reply("❌ Fitur ini hanya dapat digunakan di dalam grup!");
  }

  const cmd = String(command || m.command || "blstik")
    .toLowerCase()
    .replace(/^[^a-z0-9]+/i, "");

  let list;
  try {
    list = loadBlacklist(true);
  } catch (e) {
    console.error("[BLSTIK DB ERROR]", e);
    return m.reply("❌ Database blacklist stiker tidak dapat dibaca: " + e.message);
  }

  const scopedEntries = list
    .map((entry, idx) => ({ entry, globalIdx: idx }))
    .filter(({ entry }) => !entry.groupJid || entry.groupJid === chatJid);

  // ── List Blacklist ──
  if (LIST_CMDS.has(cmd)) {
    if (!scopedEntries.length) {
      return m.reply("📂 Daftar blacklist stiker di grup ini masih kosong.");
    }
    const lines = scopedEntries.map(({ entry }, i) => {
      const by = String(entry.addedBy || "Admin").split("@")[0];
      const dateStr = entry.date ? ` (${entry.date})` : "";
      const scopeTag = entry.groupJid ? "" : " [Global]";
      return `*#${i + 1}* • Oleh: ${by}${dateStr}${scopeTag}`;
    });
    return m.reply(
      `*📋 DAFTAR BLACKLIST STIKER (${scopedEntries.length})*\n\n` +
        lines.join("\n") +
        `\n\n_Hapus dengan reply stiker + \`${p}unblstik\` atau ketik \`${p}unblstik <nomor>\`._`
    );
  }

  const isRemove = UNBL_CMDS.has(cmd);
  const db = getDatabase();

  // Pengaturan aksi delete/warn/kick untuk Blacklist Stiker (.blstik warn on/off, kick on/off, delete on/off, status)
  if (!isRemove && !LIST_CMDS.has(cmd)) {
    const firstArg = String(m.args?.[0] || "").toLowerCase().trim();
    if (firstArg === "status" || firstArg === "setting" || firstArg === "config") {
      const cfg = getAntiConfig(db.getGroup(chatJid) || {}, "blacksticker");
      return m.reply(
        `🚫 *PENGATURAN BLACKLIST STIKER*

` +
          `> Total Stiker Terblokir: *${scopedEntries.length}*
` +
          `${formatAntiActionStatus(cfg)}

` +
          `*Command:*
` +
          `> Reply stiker + \`${p}blstik\` / \`${p}unblstik\`
` +
          `> \`${p}listblstik\`
` +
          `${formatAntiActionGuide(p, "blstik")}`
      );
    }
    const actRes = handleAntiActionSubcommand({
      m,
      db,
      featureKey: "blacksticker",
      label: "Blacklist Stiker",
    });
    if (actRes.handled) return m.reply(actRes.replyText);
  }

  // Izinkan hapus berdasarkan nomor urut di list (mis. .unblstik 1)
  if (isRemove && /^\d+$/.test(String(m.args?.[0] || "").trim())) {
    const numIdx = parseInt(m.args[0], 10) - 1;
    if (numIdx < 0 || numIdx >= scopedEntries.length) {
      return m.reply(`⚠️ Nomor #${numIdx + 1} tidak ditemukan. Cek dengan \`${p}listblstik\`.`);
    }
    list.splice(scopedEntries[numIdx].globalIdx, 1);
    saveBlacklist(list);
    await m.react("✅").catch(() => {});
    return m.reply(`✅ Stiker *#${numIdx + 1}* berhasil dihapus dari daftar hitam!`);
  }

  const quoted = m.quoted || null;
  const rawQuotedMsg = m.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
  const stickerNode =
    findStickerNode(quoted?.message || quoted) ||
    findStickerNode(rawQuotedMsg) ||
    findStickerNode(m.message);
  const target = quoted || m;
  const rawSha =
    stickerNode?.fileSha256 ||
    target?.msg?.fileSha256 ||
    rawQuotedMsg?.stickerMessage?.fileSha256 ||
    null;
  const mime = String(
    stickerNode?.mimetype ||
      target?.mimetype ||
      target?.msg?.mimetype ||
      rawQuotedMsg?.stickerMessage?.mimetype ||
      ""
  );

  const validSticker =
    Boolean(stickerNode) || /webp/i.test(mime) || target?.type === "stickerMessage" || target?.mtype === "stickerMessage";

  if (!validSticker) {
    const hint = isRemove ? "whitesticker" : "blstik";
    return m.reply(`⚠️ Balas (reply) stiker dengan perintah *${p}${hint}*!`);
  }

  await m.react("🕒").catch(() => {});

  let sha = normalizeSha256(rawSha);
  let visual = null;

  const buf = await downloadStickerBuffer(target, m, stickerNode);
  if (Buffer.isBuffer(buf) && buf.length) {
    if (!sha) {
      sha = crypto.createHash("sha256").update(buf).digest("base64");
    }
    visual = await computeVisualHash(buf);
  }

  if (!sha && !visual) {
    await m.react("❌").catch(() => {});
    const hint = isRemove ? "whitesticker" : "blstik";
    return m.reply(
      `⚠️ Gagal membaca data stiker. Pastikan kamu membalas (reply) stiker yang valid dengan perintah *${p}${hint}*!`
    );
  }

  const matchIdx = list.findIndex((entry) => {
    if (entry.groupJid && entry.groupJid !== chatJid) return false;
    const shaMatch = Boolean(sha && entry.sha256 && normalizeSha256(entry.sha256) === sha);
    const visMatch = Boolean(visual && entry.visual && entry.visual === visual);
    return shaMatch || visMatch;
  });

  if (isRemove) {
    if (matchIdx === -1) {
      await m.react("❌").catch(() => {});
      return m.reply("⚠️ Stiker ini tidak ada di dalam daftar hitam.");
    }
    list.splice(matchIdx, 1);
    saveBlacklist(list);
    await m.react("✅").catch(() => {});
    return m.reply("✅ Stiker berhasil dihapus dari daftar hitam!");
  }

  if (matchIdx !== -1) {
    await m.react("⚠️").catch(() => {});
    return m.reply("⚠️ Stiker ini sudah terdaftar di dalam daftar hitam!");
  }

  list.push({
    groupJid: chatJid,
    sha256: sha,
    visual,
    addedBy: m.sender || "Admin",
    date: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
  });
  saveBlacklist(list);
  await m.react("✅").catch(() => {});
  return m.reply(
    `✅ *Stiker berhasil dimasukkan ke daftar hitam!*\n> Member non-admin yang mengirim stiker ini akan otomatis dihapus.`
  );
}

export { pluginConfig as config, handler, checkBlackSticker };
