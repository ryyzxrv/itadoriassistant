/**
 * anagramcheck — Cek anagram dua kata (format: a|b)
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "anagramcheck",
  alias: ["anagram"],
  category: "tools",
  description: "Cek anagram dua kata (format: a|b)",
  usage: ".anagramcheck <teks>",
  example: ".anagramcheck contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => {
    if (!t) return "Format: .anagram kata1|kata2";
    const [a, b] = t.split("|").map((s) => s.toLowerCase().replace(/\s+/g, "").split("").sort().join(""));
    return a === b ? "✅ Anagram" : "❌ Bukan anagram";
  };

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
