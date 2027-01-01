/**
 * hitung-fibonacci — Deret fibonacci N
 * Fitur baru Itadori v6 free (kaguya/vanzxone style).
 */
const pluginConfig = {
  name: "hitung-fibonacci",
  alias: ["fibonacci"],
  category: "tools",
  description: "Deret fibonacci N",
  usage: ".hitung-fibonacci",
  example: ".hitung-fibonacci",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m,{text}){
  const n=parseInt(String(text||'').trim())||10;
  if(n<1||n>30) return m.reply('Format: .hitung-fibonacci <1-30>');
  const f=[0,1]; for(let i=2;i<n;i++) f.push(f[i-1]+f[i-2]);
  return m.reply(`🔢 *FIBONACCI ${n}*\n\n${f.slice(0,n).join(', ')}`);
}
export { pluginConfig as config, handler };
