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
  name: "sellsaham",
  alias: [],
  category: "saham",
  description: 'Jual lot saham dan cairkan keuntungan (.sellsaham BBCA 5)',
  usage: '.sellsaham BBCA 5',
  example: '.sellsaham BBCA 5',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const [sym, qty] = String(m.text || "").trim().split(/\s+/);
  if (!sym || !qty) return m.reply("Format: `.sellsaham <KODE> <lot|all>`\nContoh: `.sellsaham BBCA 5`");
  const r = sellAsset(m.sender, "saham", sym, qty.toLowerCase());
  if (!r.ok) return m.reply(`❌ ${r.msg}`);
  const pSign = r.profit >= 0 ? "+" : "";
  const pIcon = r.profit >= 0 ? "📈" : "📉";
  return m.reply(
    `╭─❖「 📈 *JUAL SAHAM BERHASIL* 」\n` +
    `│ ${r.icon} Emiten  : *${r.sym}* (${r.name})\n` +
    `│ 📦 Terjual : *${r.qty} lot* (Sisa: ${r.remaining})\n` +
    `│ 💰 Cair    : *+Rp${r.totalGain.toLocaleString("id-ID")} Koin*\n` +
    `│ ${pIcon} P/L     : *${pSign}Rp${r.profit.toLocaleString("id-ID")}*\n` +
    `╰─────────────────────❖`
  );

}

export { pluginConfig as config, handler };
