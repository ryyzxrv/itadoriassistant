const pluginConfig = {
  name: "stikerreact",
  alias: ["stikerreact-stickerreact"],
  category: "group",
  description: "Atur auto-react stiker dari koleksi SRT",
  usage: ".stikerreact [on|off|global on|off|sprem on|off]",
  example: ".stikerreact on",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

function getGroupSettings(db, jid) {
  return db.getGroup(jid)?.stikerReact || {};
}

function getStatusMessage(db, m) {
  const globalEnabled = db.setting("stikerReactGlobal") ?? true;
  const groupSettings = m.isGroup ? getGroupSettings(db, m.chat) : {};
  const groupEnabled = groupSettings.enabled !== false;
  const premiumEnabled = groupSettings.premium === true;

  return (
    `╭┈┈⬡ *sᴛɪᴋᴇʀ ʀᴇᴀᴄᴛ* ⬡\n` +
    `┊ Global: *${globalEnabled ? "✅ Aktif" : "❌ Nonaktif"}*\n` +
    `┊ Grup ini: *${m.isGroup ? (groupEnabled ? "✅ Aktif" : "❌ Nonaktif") : "—"}*\n` +
    `┊ Stiker premium: *${m.isGroup && premiumEnabled ? "✅ Aktif" : "❌ Nonaktif"}*\n` +
    `┊ Bot mengirim stiker acak dari koleksi SRT setelah command.\n` +
    `┊\n` +
    `┊ \`${m.prefix}stikerreact on/off\` — admin grup\n` +
    `┊ \`${m.prefix}stikerreact global on/off\` — owner\n` +
    `┊ \`${m.prefix}stikerreact sprem on/off\` — owner per grup\n` +
    `╰┈┈┈┈┈┈┈┈⬡`
  );
}

async function handler(m, { db, args = [] }) {
  const action = String(args[0] || "").toLowerCase();
  const value = String(args[1] || "").toLowerCase();

  if (!action) return m.reply(getStatusMessage(db, m));

  if (action === "global") {
    if (!m.isOwner) return m.reply("Perintah global hanya bisa digunakan owner.");
    if (!["on", "off"].includes(value)) {
      return m.reply(`Gunakan: \`${m.prefix}stikerreact global on/off\``);
    }
    db.setting("stikerReactGlobal", value === "on");
    return m.reply(`✅ Auto-react stiker global ${value === "on" ? "diaktifkan" : "dinonaktifkan"}.`);
  }

  if (action === "sprem") {
    if (!m.isOwner) return m.reply("Pengaturan stiker premium hanya bisa digunakan owner.");
    if (!m.isGroup) return m.reply("Perintah ini hanya bisa digunakan di grup.");
    if (!["on", "off"].includes(value)) {
      return m.reply(`Gunakan: \`${m.prefix}stikerreact sprem on/off\``);
    }

    const current = getGroupSettings(db, m.chat);
    db.setGroup(m.chat, {
      stikerReact: { ...current, premium: value === "on" },
    });
    return m.reply(`⭐ Stiker premium grup ${value === "on" ? "diaktifkan" : "dinonaktifkan"}.`);
  }

  if (!["on", "off"].includes(action)) {
    return m.reply(getStatusMessage(db, m));
  }
  if (!m.isGroup) return m.reply("Pengaturan ini hanya bisa digunakan di grup.");
  if (!m.isAdmin && !m.isOwner) {
    return m.reply("Hanya admin grup yang bisa mengubah pengaturan ini.");
  }

  const current = getGroupSettings(db, m.chat);
  db.setGroup(m.chat, {
    stikerReact: { ...current, enabled: action === "on" },
  });
  return m.reply(`✅ Auto-react stiker grup ${action === "on" ? "diaktifkan" : "dinonaktifkan"}.`);
}

export { pluginConfig as config, handler };
