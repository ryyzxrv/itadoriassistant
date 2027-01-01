// Satu pintu buat ambil API key fitur mana pun. Urutan prioritas:
// 1) yang diset owner lewat .setapikey (tersimpan di database, nggak perlu restart)
// 2) bawaan dari src/settings/apikey.js (config.APIkey / config.geminiApiKey)
//
// Plugin baru yang butuh API key WAJIB ambil lewat getApiKey(), jangan baca
// config.APIkey langsung — biar otomatis ikut ke-update begitu owner ganti key
// lewat .setapikey, tanpa perlu restart bot.
import config from "../../../config.js";
import { getDatabase } from "../data/database.js";

export function getApiKey(name) {
  const db = getDatabase();
  const overrides = db?.setting("apiKeys") || {};
  if (overrides[name]) return overrides[name];

  if (name === "gemini") return config.geminiApiKey || "";
  return config.APIkey?.[name] || "";
}

export function setApiKey(name, value) {
  const db = getDatabase();
  const overrides = { ...(db.setting("apiKeys") || {}) };
  if (value === null) delete overrides[name];
  else overrides[name] = value;
  db.setting("apiKeys", overrides);
}

/** Semua nama key yang dikenal (dari config.js) + status: ada isinya atau belum, dari sumber mana. */
export function listApiKeys() {
  const names = ["gemini", ...Object.keys(config.APIkey || {})];
  return names.map((name) => {
    const value = getApiKey(name);
    const db = getDatabase();
    const fromOverride = !!(db?.setting("apiKeys") || {})[name];
    return { name, hasValue: !!value, source: value ? (fromOverride ? "setapikey" : "config.js") : null, preview: value ? `...${value.slice(-4)}` : "" };
  });
}
