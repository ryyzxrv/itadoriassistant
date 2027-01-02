/**
 * title-case — Ubah teks jadi Title Case
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "title-case",
  alias: ['title-case-titlecase'],
  category: "tools",
  description: "Ubah teks jadi Title Case",
  usage: ".title-case halo dunia",
  example: ".title-case halo dunia",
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
  if(!t) return m.reply('Format: .title-case <teks>');
  const r = t.toLowerCase().replace(/\b\w/g, c=>c.toUpperCase());
  return m.reply(`🔠 *TITLE CASE*\n\n*${r}*`);
}

export { pluginConfig as config, handler };
