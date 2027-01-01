/**
———–·「 Information 」·–———
✧ bot name: Itadori
✧ creator/dev: Itadori
✧ channel: https://whatsapp.com/channel/0029Vb8iM1JIN9irRpFgjX1k
————–· 「 YT: Itadori 」·–————
 */
const pluginConfig = {
  name: "worldclock",
  alias: [],
  category: "tools",
  description: 'Lihat jam dunia saat ini (WIB, WITA, WIT, Tokyo, London, NY)',
  usage: '.worldclock',
  example: '.worldclock',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const f=tz=>new Date().toLocaleTimeString("id-ID",{timeZone:tz,hour:"2-digit",minute:"2-digit"});return m.reply(`🌍 *JAM DUNIA*\n• WIB (Jakarta): *${f("Asia/Jakarta")}*\n• WITA (Makassar): *${f("Asia/Makassar")}*\n• WIT (Jayapura): *${f("Asia/Jayapura")}*\n• Tokyo: *${f("Asia/Tokyo")}*\n• London: *${f("Europe/London")}*\n• New York: *${f("America/New_York")}*`);
}

export { pluginConfig as config, handler };
