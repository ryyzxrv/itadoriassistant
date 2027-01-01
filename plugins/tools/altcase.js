/**
 * altcase — Ubah teks jadi aLtErNaTiNg CaSe
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "altcase",
  alias: ["alternating"],
  category: "tools",
  description: "Ubah teks jadi aLtErNaTiNg CaSe",
  usage: ".altcase <teks>",
  example: ".altcase contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => (t ? [...t].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join("") : "Kirim teks");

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
