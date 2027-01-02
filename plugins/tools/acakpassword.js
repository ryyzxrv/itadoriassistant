/**
 * acakpassword — Acak password 8 karakter
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acakpassword",
  alias: ["acakpassword-passgen", "password"],
  category: "tools",
  description: "Acak password 8 karakter",
  usage: ".acakpassword",
  example: ".acakpassword",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m) {
  const s = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
  let p = '';
  for(let i=0;i<8;i++) p += s.charAt(Math.floor(Math.random()*s.length));
  return m.reply(`🔐 *PASSWORD ACAK*\n\n*${p}*`);
}

export { pluginConfig as config, handler };
