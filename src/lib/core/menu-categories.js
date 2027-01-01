/** Shared taxonomy for menu and allmenu. Unknown categories remain visible. */
export const CATEGORY_GROUPS = [
  { id: "system", title: "⚙️ SISTEM & AKUN", categories: ["main", "general", "user", "owner", "premium", "store"] },
  { id: "productivity", title: "🧰 TOOLS & PRODUKTIVITAS", categories: ["tools", "devtools", "kalkulator", "convert", "date", "edukasi", "sekolah", "kerja", "sains", "teknologi", "crypto", "saham", "vercel", "alam", "antariksa", "negara", "sejarah", "tempat"] },
  { id: "creative", title: "🎨 KREASI & MEDIA", categories: ["maker", "canvas", "rich", "sticker", "audio", "audiofx", "musik", "channel", "jpm", "pushkontak"] },
  { id: "discovery", title: "🔎 INFORMASI & EKSPLORASI", categories: ["download", "search", "stalker", "anime", "quotes", "islami", "primbon"] },
  { id: "community", title: "👥 KOMUNITAS", categories: ["group", "clan", "menfess", "roleplay", "turnamen"] },
  { id: "entertainment", title: "🎮 HIBURAN & PERMAINAN", categories: ["fun", "game", "rpg", "tebak", "cek", "benda", "hobi", "umum", "random"] },
];

export const CATEGORY_EMOJIS = {
  main: "🏠", general: "🧭", user: "👤", owner: "👑", premium: "💎", store: "🛍️",
  tools: "🛠️", devtools: "💻", kalkulator: "🧮", convert: "🔄", date: "📅", edukasi: "🎓",
  sekolah: "🏫", kerja: "💼", sains: "🔬", teknologi: "⚙️", crypto: "₿", saham: "📈",
  vercel: "▲", alam: "🌿", antariksa: "🪐", negara: "🌍", sejarah: "🏛️", tempat: "📍",
  maker: "🎨", canvas: "🖌️", rich: "✨", sticker: "🖼️", audio: "🎧", audiofx: "🎚️",
  musik: "🎵", channel: "📢", jpm: "📨", pushkontak: "📲", download: "📥", search: "🔍",
  stalker: "🕵️", "⚙️ telemetry & meta cloud": "📡", "💬 protocol & socket router": "🔌",
  "🖼️ media & cdn gateway": "🗂️", anime: "🍥", quotes: "💬", islami: "🕌", primbon: "🔮", group: "👥",
  clan: "🏰", menfess: "💌", roleplay: "🎭", turnamen: "🏆", fun: "🎉", game: "🎯",
  rpg: "⚔️", tebak: "🧩", cek: "🔮", benda: "📦", hobi: "🎲", umum: "📚", random: "🎲",
};

const categoryGroupIndex = new Map();
const categoryOrderIndex = new Map();
for (const [groupIndex, group] of CATEGORY_GROUPS.entries()) {
  group.categories.forEach((category, index) => {
    categoryGroupIndex.set(category, groupIndex);
    categoryOrderIndex.set(category, index);
  });
}

export function getCategoryEmoji(category) {
  return CATEGORY_EMOJIS[String(category || "").toLowerCase()] || "📁";
}

export function getCategoryGroup(category) {
  const key = String(category || "").toLowerCase();
  const index = categoryGroupIndex.get(key);
  return index == null ? { id: "other", title: "📂 KATEGORI LAINNYA" } : CATEGORY_GROUPS[index];
}

export function sortCategoryNames(categories) {
  return [...new Set((categories || []).map((value) => String(value)).filter(Boolean))].sort((a, b) => {
    const ak = a.toLowerCase();
    const bk = b.toLowerCase();
    const ag = categoryGroupIndex.get(ak);
    const bg = categoryGroupIndex.get(bk);
    if (ag != null || bg != null) {
      if (ag == null) return 1;
      if (bg == null) return -1;
      if (ag !== bg) return ag - bg;
      const ao = categoryOrderIndex.get(ak) ?? 999;
      const bo = categoryOrderIndex.get(bk) ?? 999;
      if (ao !== bo) return ao - bo;
    }
    return a.localeCompare(b, "id", { sensitivity: "base" });
  });
}

export function groupCategoryRows(rows, chunkSize = 10) {
  const groups = new Map();
  for (const row of rows || []) {
    const group = getCategoryGroup(row.category || row.id?.split(" ").at(-1));
    if (!groups.has(group.id)) groups.set(group.id, { title: group.title, rows: [] });
    groups.get(group.id).rows.push(row);
  }
  const sections = [];
  for (const group of groups.values()) {
    for (let i = 0; i < group.rows.length; i += chunkSize) {
      sections.push({
        title: i === 0 ? group.title : `${group.title} · LANJUTAN`,
        rows: group.rows.slice(i, i + chunkSize),
      });
    }
  }
  return sections;
}
