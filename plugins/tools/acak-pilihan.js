/**
 * acak-pilihan — Acak pilihan dari list
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "acak-pilihan",
  alias: ["acakp", "pick"],
  category: "tools",
  description: "Acak pilihan dari list",
  usage: ".acak-pilihan",
  example: ".acak-pilihan",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m,{text}){
  const a=String(text||'').split('|').map(x=>x.trim()).filter(Boolean);
  if(a.length<2) return m.reply('Format: .acak-pilihan A | B | C');
  const v=a[Math.floor(Math.random()*a.length)];
  return m.reply(`🎲 *ACAK*\n\nPilihan: ${a.join(', ')}\nHasil: *${v}*`);
}
export { pluginConfig as config, handler };
