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
  name: "sahammarket",
  alias: ['bursa', 'pasarsaham'],
  category: "saham",
  description: 'Lihat harga live 10 Saham pilihan yang naik turun dinamis',
  usage: '.sahammarket',
  example: '.sahammarket',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const state = getMarketState();
  const rows = Object.entries(STOCK_ASSETS).map(([sym, meta]) => {
    const d = state.saham[sym];
    return `│ ${meta.icon} *${sym}* : Rp${d.price.toLocaleString("id-ID")}  (${formatPct(d.price, d.prevPrice)})\n│    Grafik: \`${sparkline(d.history)}\``;
  });
  return m.reply(
    `╭─❖「 📈 *BURSA SAHAM Itadori* 」\n` +
    `${rows.join("\n")}\n` +
    `├───〔 *SENTIMEN BURSA* 〕\n` +
    `│ ${state.news}\n` +
    `╰─────────────────────❖\n` +
    `_Beli: \`.buysaham BBCA 5\` | Jual: \`.sellsaham BBCA 5\`_`
  );

}

export { pluginConfig as config, handler };
