/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */

import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "dellist",
  alias: ["hapuslist"],
  category: "store",
  description: "Hapus item produk dari daftar list store grup",
  usage: ".dellist <nama_produk>",
  example: ".dellist panel4gb",
  isOwner: false, isPremium: false, isGroup: true, isPrivate: false,
  isAdmin: true, cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m) {
  const key = (m.text || "").trim().toLowerCase();
  if (!key) return m.reply("✦ 「 🗑️ *HAPUS LIST STORE* 」\n\n✧ Format: *.dellist <nama_produk>*");

  const db = getDatabase();
  const group = db.getGroup(m.chat) || {};
  const list = { ...(group.storeList || {}) };
  if (!list[key]) return m.reply(`❌ Item *${key}* tidak ditemukan di daftar store grup.`);

  const title = list[key].title || key;
  delete list[key];
  db.setGroup(m.chat, { ...group, storeList: list });
  return m.reply(`✅ Item *${title}* berhasil dihapus dari daftar store.`);
}

export default { config: pluginConfig, handler };
