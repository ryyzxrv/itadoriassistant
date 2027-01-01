import fs from "fs";
import path from "path";
import config from "../../../config.js";

// Ikuti path database yang dikonfigurasi (config.database.path), bukan path tetap.
const DB_DIR = path.resolve(process.cwd(), config.database?.path || "./database/main");
const FILE = path.join(DB_DIR, "menustyle.json");
const SMALL = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";

export const fancy = (text) =>
  String(text).toLowerCase().replace(/[a-z]/g, (c) => SMALL[c.charCodeAt(0) - 97]);

export function loadStyles() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}

export function saveStyles(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

// Kategori baru otomatis dapat font; emoji & teks custom dipakai kalau ada
export function menuStyle(key, fallbackEmoji = "📁", fallbackText = key) {
  const saved = loadStyles()[String(key).toLowerCase()] || {};
  return {
    emoji: saved.emoji || fallbackEmoji,
    label: fancy(saved.text || fallbackText),
  };
}

// Terapkan tambah/hapus command ke daftar menu (file plugin tidak diubah)
export function applyMenuEdits(result) {
  for (const [key, s] of Object.entries(loadStyles())) {
    if (!result[key]) continue;
    const list = new Set([...result[key], ...(s.added || [])]);
    for (const cmd of s.hidden || []) list.delete(cmd);
    result[key] = [...list];
  }
  return result;
}
