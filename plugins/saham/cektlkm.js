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
  name: "cektlkm",
  alias: [],
  category: "saham",
  description: 'Cek harga & tren cepat saham TLKM',
  usage: '.cektlkm',
  example: '.cektlkm',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const state = getMarketState();
  const meta = STOCK_ASSETS['TLKM'];
  const d = state.saham['TLKM'];
  return m.reply(`${meta.icon} *${meta.name} (TLKM)*\n• Harga: *Rp${d.price.toLocaleString("id-ID")}* (${formatPct(d.price, d.prevPrice)})\n• Grafik: \`${sparkline(d.history)}\``);

}

export { pluginConfig as config, handler };
