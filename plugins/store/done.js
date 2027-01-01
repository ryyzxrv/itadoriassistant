/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */

const pluginConfig = {
  name: "done",
  alias: ["d"],
  category: "store",
  description: "Kirim status transaksi selesai/lunas (reply pesan buyer)",
  usage: ".done [catatan]",
  example: ".done Panel 4GB aktif, terima kasih!",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m) {
  const catatan = (m.text || "").trim() || m.quoted?.body || "Pesanan telah selesai";
  const buyer = m.quoted?.sender || m.sender;
  const buyerNum = String(buyer || "").split("@")[0];
  const now = new Date();
  const tgl = now.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric" });
  const jam = now.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });

  return m.reply(
    `╭─❖「 ✅ *TRANSAKSI SELESAI* 」\n` +
    `│ 👤 Buyer   : @${buyerNum}\n` +
    `│ 📅 Tanggal : ${tgl}\n` +
    `│ 🕒 Jam     : ${jam} WIB\n` +
    `│ 📝 Catatan : ${catatan}\n` +
    `│ 📌 Status  : *DONE / BERHASIL*\n` +
    `╰─────────────────────❖\n` +
    `_Terima kasih sudah order, ditunggu orderan selanjutnya!_`,
    { mentions: buyer?.includes("@") ? [buyer] : [] }
  );
}

export default { config: pluginConfig, handler };
