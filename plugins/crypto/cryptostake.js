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
  name: "cryptostake",
  alias: [],
  category: "crypto",
  description: 'Stake koin Crypto untuk bunga pasif 5% (.cryptostake BTC 1)',
  usage: '.cryptostake BTC 1',
  example: '.cryptostake BTC 1',
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {

  const [rawSym, rawQty] = String(m.text || "").trim().split(/\s+/);
  const sym = String(rawSym || "").toUpperCase();
  const qty = Math.floor(Number(rawQty));
  if (!CRYPTO_ASSETS[sym] || !qty || qty <= 0) return m.reply("Format: `.cryptostake <KODE> <jumlah>`");
  const h = getUserHoldings(m.sender);
  if (!h.crypto[sym] || h.crypto[sym].qty < qty) return m.reply(`❌ Aset *${sym}* kamu tidak cukup.`);
  h.crypto[sym].qty -= qty;
  if (h.crypto[sym].qty <= 0) delete h.crypto[sym];
  h.staked[sym] = { qty: (h.staked[sym]?.qty || 0) + qty, since: Date.now() };
  saveUserHoldings(m.sender, h);
  return m.reply(`🔒 *STAKING AKTIF!*\n> *${qty} ${sym}* berhasil di-stake. Klaim bunga kapan saja lewat \`.cryptoclaim\`!`);

}

export { pluginConfig as config, handler };
