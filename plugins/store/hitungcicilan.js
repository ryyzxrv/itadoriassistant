/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */

const pluginConfig = {
  name: "hitungcicilan",
  alias: ["hitungcicilan-cicilan"],
  category: "store",
  description: "Simulasi cicilan bulanan dengan bunga flat",
  usage: ".hitungcicilan <pinjaman> <tenor_bulan> <bunga_tahunan%>",
  example: ".hitungcicilan 6000000 12 10",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};
async function handler(m) {
  const [pokok, tenor, bunga] = (m.text || "").trim().split(/\s+/).map(Number);
  if (!pokok || !tenor || isNaN(bunga)) {
    return m.reply("✦ 「 💳 *SIMULASI CICILAN* 」\n\n✧ Format: *.hitungcicilan <nominal> <tenor_bulan> <bunga_per_tahun%>*");
  }
  const totalBunga = pokok * (bunga / 100) * (tenor / 12);
  const totalBayar = pokok + totalBunga;
  const perBulan = Math.round(totalBayar / tenor);
  return m.reply(
    `✦ 「 💳 *SIMULASI CICILAN FLAT* 」\n\n` +
    `✧ Pokok      : Rp ${pokok.toLocaleString("id-ID")}\n` +
    `✧ Tenor      : ${tenor} bulan (${bunga}%/thn)\n` +
    `✧ Total Bunga: Rp ${Math.round(totalBunga).toLocaleString("id-ID")}\n` +
    `✧ Total Bayar: Rp ${Math.round(totalBayar).toLocaleString("id-ID")}\n` +
    `✧ Cicilan/Bln: *Rp ${perBulan.toLocaleString("id-ID")}*`
  );
}
export default { config: pluginConfig, handler };
