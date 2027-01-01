/**
 * lowercasetext — Ubah teks jadi huruf kecil semua
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "lowercasetext",
  alias: ["low","lower"],
  category: "tools",
  description: "Ubah teks jadi huruf kecil semua",
  usage: ".lowercasetext <teks>",
  example: ".lowercasetext contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => (t ? t.toLowerCase() : "Kirim teks setelah perintah");

async function handler(m, { text }) {
  const t = (typeof text === "string" ? text : "").trim();
  try {
    const out = compute(t);
    return m.reply(String(out));
  } catch (e) {
    return m.reply("❌ " + (e && e.message ? e.message : String(e)));
  }
}

export { pluginConfig as config, handler };
