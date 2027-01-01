/**
 * palindromecheck — Cek apakah teks palindrom
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "palindromecheck",
  alias: ["palindrome"],
  category: "tools",
  description: "Cek apakah teks palindrom",
  usage: ".palindromecheck <teks>",
  example: ".palindromecheck contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => {
    if (!t) return "Kirim teks";
    const c = t.toLowerCase().replace(/\s+/g, ""); return c === [...c].reverse().join("") ? "✅ Palindrom" : "❌ Bukan palindrom";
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
