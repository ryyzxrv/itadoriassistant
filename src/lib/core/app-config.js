/** Central runtime configuration backed by the main database settings store. */
const MENU_VARIANTS = new Set([1, 2, 3, 4, 5]);

export function getMenuVariant(db, fallbackConfig = {}) {
  let value;
  try {
    value = db?.setting?.("menuVariant");
  } catch {}
  if (value === undefined || value === null || value === "") {
    value = fallbackConfig?.ui?.menuVariant ?? 1;
  }
  const parsed = Number(value);
  return MENU_VARIANTS.has(parsed) ? parsed : 1;
}

export async function setMenuVariant(db, value) {
  const variant = Number(value);
  if (!MENU_VARIANTS.has(variant)) {
    throw new TypeError("Variant menu harus berupa angka 1 sampai 5.");
  }
  if (!db?.setting || typeof db.save !== "function") {
    throw new Error("Database konfigurasi belum siap.");
  }

  const previous = db.setting("menuVariant");
  db.setting("menuVariant", variant);
  const saved = await db.save();
  const persisted = Number(db.setting("menuVariant"));
  if (!saved || persisted !== variant) {
    db.setting("menuVariant", previous === undefined ? 1 : previous);
    try { await db.save(); } catch {}
    throw new Error("Gagal menyimpan konfigurasi menu ke database.");
  }
  return variant;
}
