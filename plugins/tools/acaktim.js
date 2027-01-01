/**
 * acaktim — Bagi tim jadi 2 (acak)
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acaktim",
  alias: ["tim", "bagitim"],
  category: "tools",
  description: "Bagi tim jadi 2 (acak)",
  usage: ".acaktim 8",
  example: ".acaktim 8",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};


async function handler(m, { text }) {
  const n = parseInt(String(text||'').trim()) || 10;
  const t1 = [], t2 = [];
  for(let i=1;i<=n;i++){ (Math.random()<0.5 ? t1 : t2).push(i); }
  return m.reply(`👥 *BAGI TIM*\n\nTim A: ${t1.join(', ') || 'kosong'}\nTim B: ${t2.join(', ') || 'kosong'}`);
}

export { pluginConfig as config, handler };
