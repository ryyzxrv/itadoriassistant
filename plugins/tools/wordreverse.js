/**
 * wordreverse — Balik tiap kata (bukan seluruh teks)
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "wordreverse",
  alias: ["wordreverse-balikkata"],
  category: "tools",
  description: "Balik tiap kata (bukan seluruh teks)",
  usage: ".wordreverse <teks>",
  example: ".wordreverse contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => (t ? t.split(" ").map((w) => [...w].reverse().join("")).join(" ") : "Kirim teks");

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
