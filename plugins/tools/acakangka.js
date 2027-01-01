/**
 * acakangka — Acak angka 1-100
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acakangka",
  alias: ["randomnum"],
  category: "tools",
  description: "Acak angka 1-100",
  usage: ".acakangka",
  example: ".acakangka",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m) {
  const n = Math.floor(Math.random()*100)+1;
  return m.reply(`🎲 *ANGKA ACAK*\n\n*${n}*`);
}

export { pluginConfig as config, handler };
