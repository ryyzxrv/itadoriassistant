/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
const pluginConfig = {
  name: "doasafar",
  alias: [],
  category: "islami",
  description: 'Doa bepergian jauh (Safar)',
  usage: '.doasafar',
  example: '.doasafar',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  return m.reply('✈️ *DOA SAFAR*\\nاَللّٰهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هٰذَا وَاطْوِ عَنَّا بُعْدَهُ\\nArtinya: Ya Allah, mudahkanlah perjalanan kami ini dan dekatkanlah jaraknya bagi kami.');
}

export { pluginConfig as config, handler };
