import { generateWAMessageFromContent, prepareWAMessageMedia } from "@rexxhayanasidev/elaina-baileys";
import { getCategories, getCommandsByCategory, getPlugin } from "../../src/lib/core/plugins.js";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";
import { loadStyles, saveStyles, menuStyle } from "../../src/lib/core/menu-style.js";

const EXTRA = ["allmenu", "profile", "rules", "ownerbot"];

const pluginConfig = {
  name: "editmenu",
  alias: ["updateallmenu"],
  category: "owner",
  description: "Kelola pilihan menu lewat tombol",
  usage: ".editmenu",
  example: ".editmenu",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

async function sendList(m, sock, text, rows) {
  const sections = [];
  for (let i = 0; i < rows.length; i += 10) {
    sections.push({ title: `Pilihan ${i / 10 + 1}`, rows: rows.slice(i, i + 10) });
  }
  const media = await prepareWAMessageMedia(
    { image: { url: getRandomFeatureThumb() } },
    { upload: sock.waUploadToServer },
  ).catch(() => ({}));
  const msg = generateWAMessageFromContent(
    m.chat,
    {
      interactiveMessage: {
        body: { text },
        header: { hasMediaAttachment: true, ...media },
        nativeFlowMessage: {
          buttons: [{ name: "single_select", buttonParamsJson: JSON.stringify({ title: "Pilih", sections }) }],
        },
      },
    },
    { quoted: m, userJid: sock.user.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

async function handler(m, { sock, config: botConfig }) {
  const p = `${botConfig.command?.prefix || "."}editmenu`;
  const keys = [...new Set([...getCategories(), ...EXTRA])];
  const row = (title, id, description = "") => ({ title, id, description });
  const [action, rawKey, ...rest] = m.args || [];
  const key = (rawKey || "").toLowerCase();
  const value = rest.join(" ").trim();
  const data = loadStyles();

  if (String(m.command).toLowerCase() === "updateallmenu" || action === "resetok") {
    saveStyles({});
    return m.reply("✅ Semua menu kembali ke bawaan.");
  }
  if (action === "reset") {
    return sendList(m, sock, "Semua editan (emoji, teks, tambah, hapus) akan hilang. Lanjut?", [
      row("✅ Ya, reset", `${p} resetok`),
      row("❌ Batal", p),
    ]);
  }
  if (!action) {
    return sendList(m, sock, "*EDIT MENU*", [
      row("🗂️ Kelola kategori", `${p} kelola`),
      row("♻️ Update all menu", `${p} reset`, "Kembalikan ke bawaan"),
    ]);
  }
  if (action === "kelola" || !keys.includes(key)) {
    return sendList(m, sock, "Pilih kategori:", keys.map((k) => {
      const s = menuStyle(k);
      return row(`${s.emoji} ${s.label}`, `${p} pilih ${k}`);
    }));
  }

  const entry = (data[key] ||= {});
  const isCategory = !EXTRA.includes(key);
  const commands = getCommandsByCategory()[key] || [];
  const save = (message) => {
    saveStyles(data);
    return m.reply(message);
  };

  if (action === "ganti") {
    if (!value) return m.reply(`Ketik:\n${p} ganti ${key} 🗡️ | teks baru\n\nTeks saja: ${p} ganti ${key} | teks baru`);
    const [emoji, ...text] = value.split("|");
    if (emoji.trim()) entry.emoji = emoji.trim();
    if (text.join("|").trim()) entry.text = text.join("|").trim();
    return save("✅ Tampilan menu diganti.");
  }
  if (action === "tambah" && isCategory) {
    const cmd = value.toLowerCase();
    if (!cmd) return m.reply(`Ketik:\n${p} tambah ${key} namacommand`);
    if (!getPlugin(cmd)) return m.reply("❌ Command itu belum ada di bot.");
    entry.hidden = (entry.hidden || []).filter((c) => c !== cmd);
    entry.added = [...new Set([...(entry.added || []), cmd])];
    return save(`✅ ${cmd} ditambahkan ke ${key}.`);
  }
  if (action === "hapus" && isCategory) {
    const cmd = value.toLowerCase();
    if (!cmd) {
      if (!commands.length) return m.reply("Kategori ini kosong.");
      return sendList(m, sock, `Pilih yang mau dihapus dari menu ${key}:`, commands.map((c) => row(c, `${p} hapus ${key} ${c}`)));
    }
    entry.added = (entry.added || []).filter((c) => c !== cmd);
    entry.hidden = [...new Set([...(entry.hidden || []), cmd])];
    return save(`✅ ${cmd} disembunyikan dari menu ${key}.`);
  }
  if (action === "list" && isCategory) {
    return m.reply(`*${key}* (${commands.length})\n\n${commands.map((c) => `• ${c}`).join("\n") || "Kosong"}`);
  }

  const options = [row("✏️ Ganti emoji & teks", `${p} ganti ${key}`)];
  if (isCategory) {
    options.push(
      row("➕ Tambah command", `${p} tambah ${key}`),
      row("🗑️ Hapus command", `${p} hapus ${key}`),
      row("📃 List command", `${p} list ${key}`),
    );
  }
  options.push(row("⬅️ Kembali", `${p} kelola`));
  return sendList(m, sock, `Kategori: *${key}*`, options);
}

export default { config: pluginConfig, handler };
