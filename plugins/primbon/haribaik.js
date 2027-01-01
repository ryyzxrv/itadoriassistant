/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "haribaik",
  alias: [],
  category: "primbon",
  description: 'Rekomendasi hari baik minggu ini',
  usage: '.haribaik [nama]',
  example: '.haribaik [nama]',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const P=['Rabu & Jumat sangat mendukung untuk memulai proyek baru.', 'Selasa & Kamis cocok untuk diskusi penting.', 'Senin & Sabtu baik untuk rencana jangka panjang.'];const pick=P[Math.floor(Math.random()*P.length)];const who=m.text?`*${m.text}* — `:"";return m.reply(`🔮 *${pluginConfig.name.toUpperCase()}*\n> ${who}${pick}`);
}

export { pluginConfig as config, handler };
