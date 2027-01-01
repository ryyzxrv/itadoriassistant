import { getDatabase } from "../../src/lib/data/database.js";
import { getPlugin } from "../../src/lib/core/plugins.js";

const pluginConfig = {
  name: "filtercmd",
  alias: [],
  category: "group",
  description: "Izinkan command tertentu melewati batasan grup",
  usage: ".filtercmd <add/del/list/clear> [command]",
  example: ".filtercmd add sticker",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

function getPrimaryName(plugin, fallback) {
  const name = Array.isArray(plugin?.config?.name)
    ? plugin.config.name[0]
    : plugin?.config?.name;
  return String(name || fallback || "").toLowerCase();
}

async function handler(m) {
  const db = getDatabase();
  const group = db.getGroup(m.chat) || {};
  const commands = Array.isArray(group.filtercmd)
    ? [...new Set(group.filtercmd.map((name) => String(name).toLowerCase()))]
    : [];
  const [actionRaw = "", ...commandParts] = m.args || [];
  const action = String(actionRaw).toLowerCase();
  const requested = commandParts
    .join(" ")
    .trim()
    .replace(/^[.!/#]+/, "")
    .toLowerCase();

  if (!action || action === "list") {
    return m.reply(
      `📋 *FILTERCMD — COMMAND YANG DIIZINKAN*\n\n` +
        `> ${commands.length ? commands.map((name) => `• ${name}`).join("\n") : "Belum ada command."}\n\n` +
        `> Tambah: \`${m.prefix}filtercmd add <command>\`\n` +
        `> Hapus: \`${m.prefix}filtercmd del <command>\`\n` +
        `> Kosongkan: \`${m.prefix}filtercmd clear\``
    );
  }

  if (action === "clear") {
    if (!commands.length) return m.reply("Daftar filtercmd sudah kosong.");
    db.setGroup(m.chat, { filtercmd: [] });
    await m.react("✅");
    return m.reply("✅ Daftar filtercmd berhasil dikosongkan.");
  }

  if (!["add", "del", "remove"].includes(action) || !requested) {
    return m.reply(
      `Gunakan:\n` +
        `• \`${m.prefix}filtercmd add <command>\`\n` +
        `• \`${m.prefix}filtercmd del <command>\`\n` +
        `• \`${m.prefix}filtercmd list\`\n` +
        `• \`${m.prefix}filtercmd clear\``
    );
  }

  const targetPlugin = getPlugin(requested);
  const target = getPrimaryName(targetPlugin, requested);
  const exists = commands.includes(target);

  if (action === "add") {
    if (!targetPlugin) {
      return m.reply(`❌ Command \`${requested}\` tidak ditemukan di plugin bot.`);
    }
    if (exists) return m.reply(`Command \`${target}\` sudah ada di filtercmd.`);
    db.setGroup(m.chat, { filtercmd: [...commands, target] });
    await m.react("✅");
    return m.reply(
      `✅ Command \`${target}\` ditambahkan.\n` +
        `Command ini boleh melewati batasan \`botmode\` dan \`adminonlygroup\`, tetapi permission khusus pluginnya tetap berlaku.`
    );
  }

  if (!exists) return m.reply(`Command \`${target}\` tidak ada di filtercmd.`);
  db.setGroup(m.chat, {
    filtercmd: commands.filter((name) => name !== target),
  });
  await m.react("✅");
  return m.reply(`✅ Command \`${target}\` dihapus dari filtercmd.`);
}

export { pluginConfig as config, handler };
