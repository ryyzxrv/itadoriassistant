/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "organtubuh",
  alias: [],
  category: "edukasi",
  description: 'Fungsi organ vital tubuh manusia',
  usage: '.organtubuh',
  example: '.organtubuh',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('🫀 *ORGAN VITAL MANUSIA*\\n• Jantung: memompa darah\\n• Paru-paru: pertukaran O2 & CO2\\n• Hati: detoksifikasi & metabolisme\\n• Ginjal: menyaring racun darah\\n• Otak: pusat saraf & kendali');
}

export { pluginConfig as config, handler };
