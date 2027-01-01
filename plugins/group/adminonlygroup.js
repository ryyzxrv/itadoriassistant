import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "adminonlygroup",
  alias: [],
  category: "group",
  description: "Batasi penggunaan command bot di grup hanya untuk admin",
  usage: ".adminonlygroup <on/off>",
  example: ".adminonlygroup on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const db = getDatabase();
  const group = db.getGroup(m.chat) || {};
  const mode = String(m.args?.[0] || "").toLowerCase();
  const enabled = group.adminOnlyGroup === true;

  if (!mode || mode === "status") {
    return m.reply(
      `🔐 *ADMIN ONLY GROUP*\n\n` +
        `> Status: *${enabled ? "ON" : "OFF"}*\n` +
        `> Gunakan: \`${m.prefix}adminonlygroup on/off\`\n` +
        `> Command yang diizinkan lewat \`${m.prefix}filtercmd\` tetap bisa dipakai.`
    );
  }

  if (mode !== "on" && mode !== "off") {
    return m.reply(`Gunakan: \`${m.prefix}adminonlygroup on/off\``);
  }

  const next = mode === "on";
  if (enabled === next) {
    return m.reply(`Admin only group sudah *${next ? "ON" : "OFF"}*.`);
  }

  db.setGroup(m.chat, { adminOnlyGroup: next });
  await m.react("✅");
  return m.reply(
    next
      ? `🔐 *ADMIN ONLY GROUP AKTIF*\n\nHanya admin grup yang bisa memakai command bot. Command yang diizinkan lewat \`${m.prefix}filtercmd\` tetap bisa dipakai member.`
      : `🔓 *ADMIN ONLY GROUP NONAKTIF*\n\nSemua anggota grup dapat memakai command bot sesuai permission masing-masing.`
  );
}

export { pluginConfig as config, handler };
