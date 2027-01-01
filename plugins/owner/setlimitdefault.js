/**
 * Mengatur limit awal untuk user baru.
 * Nilai disimpan di database settings dan dipakai oleh Database.setUser().
 */
import config from '../../config.js';

const pluginConfig = {
  name: 'setlimitdefault',
  alias: ['setdefaultlimit', 'limitdefault'],
  category: 'owner',
  description: 'Set default limit untuk user baru',
  usage: '.setlimitdefault <jumlah>',
  example: '.setlimitdefault 50',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { db }) {
  const raw = m.args?.[0];
  const currentDefault = db.setting('defaultLimit') ?? config.energi?.default ?? config.limits?.default ?? 25;

  if (raw === undefined || raw === '') {
    return m.reply(
      `📊 *SET DEFAULT LIMIT*\n\n` +
      `> Limit default saat ini: \`${currentDefault}\`\n\n` +
      `*Cara pakai:*\n> \`${m.prefix}setlimitdefault <jumlah>\`\n\n` +
      `*Contoh:*\n> \`${m.prefix}setlimitdefault 50\``
    );
  }

  const newLimit = Number(raw);
  if (!Number.isSafeInteger(newLimit) || newLimit < 1 || newLimit > 1000) {
    return m.reply('❌ Limit harus berupa bilangan bulat antara 1–1000.');
  }

  db.setting('defaultLimit', newLimit);
  const saved = await db.save();
  if (!saved) return m.reply('❌ Pengaturan gagal disimpan ke database. Coba lagi.');

  return m.reply(
    `✅ *DEFAULT LIMIT DIPERBARUI*\n\n` +
    `> Nilai baru: \`${newLimit}\`\n` +
    `> Berlaku untuk user baru yang dibuat setelah perubahan ini.\n` +
    `> Limit user lama tidak diubah.`
  );
}

export { pluginConfig as config, handler };
