/**
 * hitungchar — Hitung jumlah karakter
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "hitungchar",
  alias: ['countchar', 'charcount'],
  category: "tools",
  description: "Hitung jumlah karakter",
  usage: ".hitungchar halo",
  example: ".hitungchar halo dunia",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m, { text }) {
  const t = String(text||'').trim();
  if(!t) return m.reply('Format: .hitungchar <teks>');
  return m.reply(`🔢 *JUMLAH KARAKTER*\n\nTeks: ${t}\nTotal karakter: *${t.length}*\nKarakter tanpa spasi: *${t.replace(/\s/g,'').length}*`);
}

export { pluginConfig as config, handler };
