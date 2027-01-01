/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { CRYPTO_ASSETS, STOCK_ASSETS, getMarketState, formatPct, sparkline, getUserHoldings, saveUserHoldings, buyAsset, sellAsset } from "../../src/lib/features/Itadori-market.js";
import { getDatabase } from "../../src/lib/data/database.js";
const pluginConfig = {
  name: "beritapasar",
  alias: [],
  category: "saham",
  description: 'Lihat & perbarui berita bursa saham + fluktuasi harga terbaru',
  usage: '.beritapasar',
  example: '.beritapasar',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const state = getMarketState(true);
  return m.reply(`╭─❖「 📰 *BERITA BURSA SAHAM* 」\n│ ${state.news}\n│ _Harga saham baru saja bergerak! Cek via \`.sahammarket\`._\n╰─────────────────────❖`);

}

export { pluginConfig as config, handler };
