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
  name: "btcprice",
  alias: [],
  category: "crypto",
  description: 'Cek harga & grafik cepat koin BTC',
  usage: '.btcprice',
  example: '.btcprice',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const state = getMarketState();
  const meta = CRYPTO_ASSETS['BTC'];
  const d = state.crypto['BTC'];
  return m.reply(`${meta.icon} *${meta.name} (BTC)*\n• Harga: *Rp${d.price.toLocaleString("id-ID")}* (${formatPct(d.price, d.prevPrice)})\n• Grafik: \`${sparkline(d.history)}\``);

}

export { pluginConfig as config, handler };
