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
  usage: '.setlimitdefault <jumlah> [all] | harian <jumlah>',
  example: '.setlimitdefault 50 all',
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
      `> \`${m.prefix}setlimitdefault <jumlah>\` — untuk user baru\n` +
      `> \`${m.prefix}setlimitdefault <jumlah> all\` — reset limit semua user\n` +
      `> \`${m.prefix}setlimitdefault harian <jumlah>\` — ubah limit harian\n\n` +
      `*Contoh:*\n> \`${m.prefix}setlimitdefault 50 all\`\n> \`${m.prefix}setlimitdefault harian 20\``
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

  const applyAll = args.slice(1).some((a) => a.toLowerCase() === 'all');
  db.setting('defaultLimit', newLimit);
  db.setting('_lastEnergiDefault', newLimit);

  let changed = 0;
  if (applyAll) {
    const users = db.getAllUsers();
    for (const jid of Object.keys(users)) {
      const user = users[jid];
      if (!user || typeof user !== 'object') continue;
      if (Number(user.energi) === -1) continue;
      user.energi = newLimit;
      changed++;
    }
  }

  const saved = await db.save();
  if (!saved) return m.reply('❌ Pengaturan gagal disimpan ke database. Coba lagi.');

  return m.reply(
    `✅ *DEFAULT LIMIT DIPERBARUI* ✅\n\n` +
    `╭┈┈⬡「 ⚙️ *ᴅᴇᴛᴀɪʟ* 」\n` +
    `┃ Nilai baru : \`${newLimit}\`\n` +
    `┃ Cakupan    : ${applyAll ? `semua user (${changed} user direset)` : 'user baru saja'}\n` +
    `┃ Unlimited  : tetap \`-1\` (tidak diubah)\n` +
    `╰┈┈⬡\n\n` +
    (applyAll ? `> Semua user sudah memakai limit baru.` : `> Tambahkan \`all\` untuk reset semua user.`)
  );
}

export { pluginConfig as config, handler };
