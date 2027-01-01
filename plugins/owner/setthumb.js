import { getDatabase } from "../../src/lib/data/database.js";
import { getThumbUrl, getFeatureThumbs } from "../../src/lib/core/media.js";
import config from "../../config.js";

const pluginConfig = {
  name: "setthumb",
  alias: ["setmedia", "cekmedia"],
  category: "owner",
  description: "Mengatur thumbnail dan pool banner command",
  usage: ".setthumb <key|feature> [url|list|reset]",
  example: ".setthumb feature https://example.com/banner.jpg",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const isUrl = (value) => /^https?:\/\/\S+$/i.test(String(value || ""));

async function handler(m, { args = [] }) {
  const db = getDatabase();
  const [rawKey, ...rest] = args;
  const value = rest.join(" ").trim();
  const key = String(rawKey || "").trim().toLowerCase();

  if (key === "feature") {
    const current = getFeatureThumbs();
    if (!value || value.toLowerCase() === "list") {
      return m.reply(
        `🖼️ *POOL BANNER COMMAND*\n\n${current.map((url, index) => `${index + 1}. ${url}`).join("\n") || "Belum ada banner."}\n\n` +
        `Tambah: ${m.prefix}setthumb feature <url>\nReset: ${m.prefix}setthumb feature reset`,
      );
    }
    if (value.toLowerCase() === "reset") {
      db.setting("featureThumbs", null);
      const saved = await db.save();
      return m.reply(saved ? "♻️ Pool banner dikembalikan ke daftar default config." : "❌ Gagal menyimpan perubahan.");
    }
    if (!isUrl(value)) return m.reply("❌ URL banner tidak valid. Gunakan URL HTTP/HTTPS.");
    const next = [...new Set([...current, value])];
    db.setting("featureThumbs", next);
    const saved = await db.save();
    return m.reply(saved ? `✅ Banner ditambahkan ke pool. Total: *${next.length}*` : "❌ Gagal menyimpan perubahan.");
  }

  const thumbKeys = Object.keys(config.thumbUrl || {});
  if (!key) {
    const rows = thumbKeys.map((name) => `• ${name}: ${getThumbUrl(name) || "-"}`);
    return m.reply(`🖼️ *MEDIA BOT*\n\n${rows.join("\n")}\n\nUbah: ${m.prefix}setthumb <key> <url>\nReset: ${m.prefix}setthumb <key> reset`);
  }

  const name = key === "ppkosong" ? "ppKosong" : key;
  if (!thumbKeys.includes(name)) return m.reply(`❌ Key tidak dikenal.\nPilihan: ${thumbKeys.join(", ")}`);
  const mediaUrl = { ...(db.setting("mediaUrl") || {}) };
  if (value.toLowerCase() === "reset") {
    delete mediaUrl[name];
    db.setting("mediaUrl", mediaUrl);
    const saved = await db.save();
    return m.reply(saved ? `♻️ Override *${name}* dihapus.` : "❌ Gagal menyimpan perubahan.");
  }
  if (!isUrl(value)) return m.reply(`❌ URL tidak valid. Contoh: ${m.prefix}setthumb ${name} https://example.com/image.jpg`);
  mediaUrl[name] = value;
  db.setting("mediaUrl", mediaUrl);
  const saved = await db.save();
  return m.reply(saved ? `✅ *${name}* berhasil diperbarui.` : "❌ Gagal menyimpan perubahan.");
}

export { pluginConfig as config, handler };
