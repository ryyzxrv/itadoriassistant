/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ version: v6 free
✧ creator/dev: arthazy
————–· 「 YT: ARTHAZYY 」·–————
 * Helper pengaturan & eksekusi aksi proteksi grup (delete / warn / kick)
 * Digunakan oleh fitur proteksi grup seperti Blacklist Stiker (.blstik).
 */

const DEFAULT_ANTI_CONFIG = {
  delete: true,
  warn: false,
  kick: false,
  maxWarn: 3,
};

function getAntiConfig(groupData = {}, featureKey = "default") {
  const saved = groupData?.antiActions?.[featureKey] || {};
  return {
    delete: saved.delete !== undefined ? Boolean(saved.delete) : DEFAULT_ANTI_CONFIG.delete,
    warn: saved.warn !== undefined ? Boolean(saved.warn) : DEFAULT_ANTI_CONFIG.warn,
    kick: saved.kick !== undefined ? Boolean(saved.kick) : DEFAULT_ANTI_CONFIG.kick,
    maxWarn: Number(saved.maxWarn) > 0 ? Number(saved.maxWarn) : DEFAULT_ANTI_CONFIG.maxWarn,
  };
}

function saveAntiConfig(db, chatId, featureKey, nextCfg) {
  const groupData = db.getGroup(chatId) || {};
  const antiActions = { ...(groupData.antiActions || {}), [featureKey]: nextCfg };
  db.setGroup(chatId, { antiActions });
  if (typeof db.save === "function") db.save();
  return nextCfg;
}

function formatAntiActionStatus(cfg = DEFAULT_ANTI_CONFIG) {
  const flag = (v) => (v ? "✅ ON" : "❌ OFF");
  return [
    `› Hapus Pesan : ${flag(cfg.delete)}`,
    `› Peringatan  : ${flag(cfg.warn)} (maks ${cfg.maxWarn}x)`,
    `› Auto Kick   : ${flag(cfg.kick)}`,
  ].join("\n");
}

function formatAntiActionGuide(prefix = ".", cmd = "blstik") {
  return [
    `› \`${prefix}${cmd} delete on/off\``,
    `› \`${prefix}${cmd} warn on/off\``,
    `› \`${prefix}${cmd} kick on/off\``,
    `› \`${prefix}${cmd} maxwarn <angka>\``,
    `› \`${prefix}${cmd} status\``,
  ].join("\n");
}

function handleAntiActionSubcommand({ m, db, featureKey, label = "Proteksi Grup" }) {
  const args = Array.isArray(m?.args) ? m.args : [];
  const sub = String(args[0] || "").toLowerCase().trim();
  const val = String(args[1] || "").toLowerCase().trim();
  const chatId = m?.chat || m?.key?.remoteJid;

  if (!["delete", "warn", "kick", "maxwarn"].includes(sub)) {
    return { handled: false, replyText: "" };
  }

  const groupData = db.getGroup(chatId) || {};
  const cfg = getAntiConfig(groupData, featureKey);

  if (sub === "maxwarn") {
    const num = parseInt(val, 10);
    if (!Number.isFinite(num) || num < 1 || num > 10) {
      return {
        handled: true,
        replyText: `⚠️ Masukkan batas peringatan antara 1 sampai 10.\nContoh: \`${m.prefix || "."}${m.command || "blstik"} maxwarn 3\``,
      };
    }
    cfg.maxWarn = num;
    saveAntiConfig(db, chatId, featureKey, cfg);
    return {
      handled: true,
      replyText: `✅ Batas peringatan *${label}* diatur ke *${num}x*.\n\n${formatAntiActionStatus(cfg)}`,
    };
  }

  if (!["on", "off", "true", "false", "1", "0"].includes(val)) {
    return {
      handled: true,
      replyText: `⚠️ Gunakan *on* atau *off*.\nContoh: \`${m.prefix || "."}${m.command || "blstik"} ${sub} on\``,
    };
  }

  const enabled = ["on", "true", "1"].includes(val);
  cfg[sub] = enabled;
  saveAntiConfig(db, chatId, featureKey, cfg);
  return {
    handled: true,
    replyText: `✅ Aksi *${sub}* untuk *${label}* telah di-${enabled ? "aktifkan" : "nonaktifkan"}.\n\n${formatAntiActionStatus(cfg)}`,
  };
}

async function executeAntiAction({
  sock,
  db,
  chatId,
  m,
  sender,
  featureKey = "default",
  label = "Proteksi Grup",
  reason = "melanggar aturan grup",
}) {
  const groupData = db.getGroup(chatId) || {};
  const cfg = getAntiConfig(groupData, featureKey);
  const senderTag = String(sender || "").split("@")[0].split(":")[0];

  if (cfg.delete && m?.key) {
    try {
      await sock.sendMessage(chatId, {
        delete: {
          remoteJid: chatId,
          fromMe: false,
          id: m.key.id,
          participant: m.key.participant || sender,
        },
      });
    } catch {}
  }

  let shouldKick = Boolean(cfg.kick);
  let warnCount = 0;

  if (cfg.warn && sender) {
    const warnMap = { ...(groupData.antiWarns || {}) };
    const featureWarns = { ...(warnMap[featureKey] || {}) };
    warnCount = (Number(featureWarns[sender]) || 0) + 1;
    featureWarns[sender] = warnCount;
    warnMap[featureKey] = featureWarns;
    db.setGroup(chatId, { antiWarns: warnMap });
    if (typeof db.save === "function") db.save();

    if (warnCount >= cfg.maxWarn) {
      shouldKick = true;
      delete featureWarns[sender];
      warnMap[featureKey] = featureWarns;
      db.setGroup(chatId, { antiWarns: warnMap });
      if (typeof db.save === "function") db.save();
    }
  }

  if (shouldKick && sender) {
    try {
      await sock.sendMessage(chatId, {
        text: `🚫 *${label}* — @${senderTag} dikeluarkan karena ${reason}.`,
        mentions: [sender],
      });
      await sock.groupParticipantsUpdate(chatId, [sender], "remove");
    } catch {}
    return true;
  }

  if (cfg.warn && warnCount > 0) {
    try {
      await sock.sendMessage(chatId, {
        text: `⚠️ *${label}* — @${senderTag} ${reason}.\nPeringatan: *${warnCount}/${cfg.maxWarn}*`,
        mentions: [sender],
      });
    } catch {}
    return true;
  }

  if (cfg.delete) {
    try {
      await sock.sendMessage(chatId, {
        text: `⚠️ *${label}* — Pesan dari @${senderTag} dihapus karena ${reason}.`,
        mentions: [sender],
      });
    } catch {}
    return true;
  }

  return false;
}

export {
  getAntiConfig,
  handleAntiActionSubcommand,
  formatAntiActionStatus,
  formatAntiActionGuide,
  executeAntiAction,
};
