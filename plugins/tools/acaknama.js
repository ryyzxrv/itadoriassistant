/**
 * acaknama — Acak nama dari list
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acaknama",
  alias: ["randomname", "acaknama-acak"],
  category: "tools",
  description: "Acak nama dari list",
  usage: ".acaknama budi sari andi",
  example: ".acaknama budi sari andi",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m, { text }) {
  const a = String(text||'').trim().split(/\s+/);
  if(a.length<2) return m.reply('Format: .acaknama <nama1 nama2 ...>');
  const v = a[Math.floor(Math.random()*a.length)];
  return m.reply(`🎯 *NAMA ACAK*\n\nDipilih: *${v}*`);
}

export { pluginConfig as config, handler };
