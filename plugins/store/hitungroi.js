/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */

const pluginConfig = {
  name: "hitungroi",
  alias: ["roi"],
  category: "store",
  description: "Hitung Return on Investment (ROI) dari modal dan hasil kembali",
  usage: ".hitungroi <modal> <hasil_kembali>",
  example: ".hitungroi 1000000 1450000",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};
async function handler(m) {
  const [modal, hasil] = (m.text || "").trim().split(/\s+/).map(Number);
  if (!modal || isNaN(hasil) || modal <= 0) {
    return m.reply("✦ 「 📈 *KALKULATOR ROI* 」\n\n✧ Format: *.hitungroi <modal> <hasil_kembali>*\n✧ Contoh: *.hitungroi 1000000 1450000*");
  }
  const net = hasil - modal;
  const roi = (net / modal) * 100;
  return m.reply(
    `✦ 「 📈 *RETURN ON INVESTMENT* 」\n\n` +
    `✧ Modal Awal : Rp ${modal.toLocaleString("id-ID")}\n` +
    `✧ Hasil      : Rp ${hasil.toLocaleString("id-ID")}\n` +
    `✧ Laba/Rugi  : ${net >= 0 ? "+" : ""}Rp ${net.toLocaleString("id-ID")}\n` +
    `✧ ROI        : *${roi >= 0 ? "+" : ""}${roi.toFixed(2)}%*`
  );
}
export default { config: pluginConfig, handler };
