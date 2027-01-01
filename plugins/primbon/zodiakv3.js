/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "zodiakv3",
  alias: [],
  category: "primbon",
  description: 'Cek Zodiak berdasarkan tanggal lahir (.zodiak DD-MM)',
  usage: '.zodiak',
  example: '.zodiak',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const [dd,mm]=(m.text||"").split(/[-/\s]/).map(Number);if(!dd||!mm)return m.reply("Format: .zodiak 17-08");const Z=[[1,20,"Capricorn"],[2,19,"Aquarius"],[3,20,"Pisces"],[4,20,"Aries"],[5,21,"Taurus"],[6,21,"Gemini"],[7,22,"Cancer"],[8,23,"Leo"],[9,23,"Virgo"],[10,23,"Libra"],[11,22,"Scorpio"],[12,22,"Sagittarius"],[12,32,"Capricorn"]];const z=Z.find(([m1,d1])=>mm<m1||(mm===m1&&dd<=d1))?.[2]||"Capricorn";return m.reply(`♈ *ZODIAK:* *${z}*`);
}

export { pluginConfig as config, handler };
