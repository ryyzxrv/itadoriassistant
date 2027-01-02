/**
 * acakpin — Acak angka PIN 6 digit
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acakpin",
  alias: ["acakpin-pinrandom", "acakpin-pin"],
  category: "tools",
  description: "Acak angka PIN 6 digit",
  usage: ".acakpin",
  example: ".acakpin",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m) {
  const pin = String(Math.floor(Math.random()*1000000)).padStart(6,'0');
  return m.reply(`🔢 *PIN ACAK*\n\n*${pin}*\n\n> Simpan dengan aman, jangan dibagikan.`);
}

export { pluginConfig as config, handler };
