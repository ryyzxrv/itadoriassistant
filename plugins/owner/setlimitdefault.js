/**
 * Mengatur limit default untuk user baru dan limit harian.
 * Nilai disimpan di database settings dan dibaca oleh Database.getDefaultLimit()
 * serta daily-limit.js, jadi tidak tertimpa config saat restart.
 */
import config from '../../config.js';
import { getDatabase } from '../../src/lib/data/database.js';

const pluginConfig = {
  name: 'setlimitdefault',
  alias: ['setdefaultlimit', 'limitdefault'],
  category: 'owner',
  description: 'Set default limit user baru dan limit harian',
  usage: '.setlimitdefault <jumlah> [new] | harian <jumlah>',
  example: '.setlimitdefault 25',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function currentInfo(db) {
  const defaultLimit = db.getDefaultLimit?.() ?? config.energi?.default ?? 25;
  const dailyRaw = Number(db.setting('dailyLimit'));
  const dailyLimit = Number.isSafeInteger(dailyRaw) && dailyRaw > 0 ? dailyRaw : 10;
  return { defaultLimit, dailyLimit };
}

async function handler(m, ctx = {}) {
  const db = ctx.db || getDatabase();
  const args = (m.text || '').trim().split(/\s+/).filter(Boolean);
  const first = args[0]?.toLowerCase();

  if (!first) {
    const { defaultLimit, dailyLimit } = currentInfo(db);
    return m.reply(
      `📊 *SET DEFAULT LIMIT* 📊\n\n` +
      `╭┈┈⬡「 ⚙️ *sᴇᴛᴛɪɴɢ sᴀᴀᴛ ɪɴɪ* 」\n` +
      `┃ 👤 Limit default : \`${defaultLimit}\`\n` +
      `┃ 📅 Limit harian  : \`${dailyLimit}\`\n` +
      `╰┈┈⬡\n\n` +
      `*Cara pakai:*\n` +
      `> \`${m.prefix}setlimitdefault <jumlah>\` — berlaku untuk semua user\n` +
      `> \`${m.prefix}setlimitdefault <jumlah> new\` — hanya user baru\n` +
      `> \`${m.prefix}setlimitdefault harian <jumlah>\` — ubah limit harian saja\n\n` +
      `*Contoh:*\n> \`${m.prefix}setlimitdefault 25\`\n> \`${m.prefix}setlimitdefault harian 20\``
    );
  }

  if (first === 'harian' || first === 'daily') {
    const dailyLimit = Number(args[1]);
    if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 10000) {
      return m.reply(`❌ Limit harian harus bilangan bulat antara 1–10000.\n\nContoh: \`${m.prefix}setlimitdefault harian 20\``);
    }
    db.setting('dailyLimit', dailyLimit);
    const saved = await db.save();
    if (!saved) return m.reply('❌ Pengaturan gagal disimpan ke database. Coba lagi.');
    return m.reply(
      `✅ *LIMIT HARIAN DIPERBARUI* ✅\n\n` +
      `╭┈┈⬡「 📅 *ʟɪᴍɪᴛ ʜᴀʀɪᴀɴ* 」\n` +
      `┃ Nilai baru : \`${dailyLimit}\` fitur / hari\n` +
      `┃ Berlaku    : semua user mulai sekarang\n` +
      `╰┈┈⬡`
    );
  }

  const newLimit = Number(first);
  if (!Number.isSafeInteger(newLimit) || newLimit < 1 || newLimit > 1000000) {
    return m.reply(`❌ Limit harus berupa bilangan bulat antara 1–1000000.\n\nContoh: \`${m.prefix}setlimitdefault 50\``);
  }

  // Default: berlaku untuk semua user. Pakai argumen `new` untuk user baru saja.
  const onlyNew = args.slice(1).some((a) => ['new', 'baru'].includes(a.toLowerCase()));
  db.setting('defaultLimit', newLimit);
  db.setting('_lastEnergiDefault', newLimit);
  // Samakan limit harian supaya tampilan .limit tidak beda angka lagi.
  db.setting('dailyLimit', newLimit);

  let changed = 0;
  if (!onlyNew) {
    const users = db.getAllUsers();
    const entries = Array.isArray(users) ? users.map((u, i) => [String(i), u]) : Object.entries(users || {});
    for (const [jid, user] of entries) {
      if (!user || typeof user !== 'object') continue;
      // Unlimited, owner, dan premium tidak diturunkan limitnya.
      if (Number(user.energi) === -1) continue;
      let isOwner = false;
      let isPremium = Boolean(user.isPremium);
      try {
        const digits = String(jid).replace(/[^0-9]/g, '');
        const ownerNumbers = Array.isArray(config.owner?.number) ? config.owner.number : [];
        if (digits && ownerNumbers.some((own) => String(own).replace(/[^0-9]/g, '') === digits)) isOwner = true;
        if (!isOwner && typeof config.isOwner === 'function') isOwner = Boolean(config.isOwner(jid));
        if (!isPremium && typeof config.isPremium === 'function') isPremium = Boolean(config.isPremium(jid));
      } catch {}
      if (isOwner || isPremium) continue;
      user.energi = newLimit;
      changed++;
    }
  }

  const saved = await db.save();
  if (!saved) return m.reply('❌ Pengaturan gagal disimpan ke database. Coba lagi.');

  return m.reply(
    `✅ *DEFAULT LIMIT DIPERBARUI* ✅\n\n` +
    `╭┈┈⬡「 ⚙️ *ᴅᴇᴛᴀɪʟ* 」\n` +
    `┃ Energi user : \`${newLimit}\`\n` +
    `┃ Limit harian: \`${newLimit}\` fitur / hari\n` +
    `┃ Cakupan    : ${onlyNew ? 'user baru saja' : `semua user (${changed} user direset)`}\n` +
    `┃ Unlimited  : tetap \`-1\` (tidak diubah)\n` +
    `╰┈┈⬡\n\n` +
    (onlyNew ? `> Hanya user baru yang memakai limit baru.` : `> Semua user sudah memakai limit baru.`)
  );
}

export { pluginConfig as config, handler };
