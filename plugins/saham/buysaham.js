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
  name: "buysaham",
  alias: [],
  category: "saham",
  description: 'Beli lot saham pakai Koin (.buysaham BBCA 5 atau all)',
  usage: '.buysaham BBCA 5',
  example: '.buysaham BBCA 5',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const [sym, qty] = String(m.text || "").trim().split(/\s+/);
  if (!sym || !qty) return m.reply("Format: `.buysaham <KODE> <lot|all>`\nContoh: `.buysaham BBCA 5` atau `.buysaham NVDA all`");
  const r = buyAsset(m.sender, "saham", sym, qty.toLowerCase());
  if (!r.ok) return m.reply(`❌ ${r.msg}`);
  return m.reply(
    `╭─❖「 📈 *BELI SAHAM BERHASIL* 」\n` +
    `│ ${r.icon} Emiten : *${r.sym}* (${r.name})\n` +
    `│ 📦 Jumlah : *${r.qty} lot*\n` +
    `│ 💵 Harga  : Rp${r.price.toLocaleString("id-ID")}/lot\n` +
    `│ 💰 Total  : *Rp${r.totalCost.toLocaleString("id-ID")} Koin*\n` +
    `│ 📊 Total Punya: *${r.newQty} lot* (Avg Rp${r.newAvg.toLocaleString("id-ID")})\n` +
    `╰─────────────────────❖`
  );

}

export { pluginConfig as config, handler };
