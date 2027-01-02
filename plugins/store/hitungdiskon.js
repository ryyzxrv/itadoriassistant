/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */

const pluginConfig = {
  name: "hitungdiskon",
  alias: ["hitungdiskon-diskon"],
  category: "store",
  description: "Hitung harga akhir setelah diskon (mendukung diskon bertingkat)",
  usage: ".hitungdiskon <harga> <diskon1%> [diskon2%]",
  example: ".hitungdiskon 200000 30 10",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};
async function handler(m) {
  const parts = (m.text || "").trim().split(/\s+/).map(Number).filter(n => !isNaN(n));
  if (parts.length < 2 || parts[0] <= 0) {
    return m.reply("✦ 「 🏷️ *HITUNG DISKON* 」\n\n✧ Format: *.hitungdiskon <harga> <persen1> [persen2]*\n✧ Contoh: *.hitungdiskon 200000 30 10*");
  }
  const awal = parts[0];
  let akhir = awal;
  const list = parts.slice(1);
  for (const d of list) akhir = akhir * (1 - d / 100);
  const hemat = awal - akhir;
  return m.reply(
    `✦ 「 🏷️ *KALKULATOR DISKON* 」\n\n` +
    `✧ Harga Awal  : Rp ${awal.toLocaleString("id-ID")}\n` +
    `✧ Diskon      : ${list.map(d => d + "%").join(" + ")}\n` +
    `✧ Hemat       : Rp ${Math.round(hemat).toLocaleString("id-ID")}\n` +
    `✧ Harga Akhir : *Rp ${Math.round(akhir).toLocaleString("id-ID")}*`
  );
}
export default { config: pluginConfig, handler };
