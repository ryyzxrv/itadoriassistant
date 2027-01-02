/**
 * countchars — Hitung jumlah karakter teks
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "countchars",
  alias: ["hitungkarakter", "countchars-charcount"],
  category: "tools",
  description: "Hitung jumlah karakter teks",
  usage: ".countchars <teks>",
  example: ".countchars contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => `Jumlah karakter: ${t ? t.length : 0}`;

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
