/**
 * caesarcipher — Caesar cipher (format: teks|shift)
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "caesarcipher",
  alias: ["caesarcipher-caesar"],
  category: "tools",
  description: "Caesar cipher (format: teks|shift)",
  usage: ".caesarcipher <teks>",
  example: ".caesarcipher contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => {
    if (!t) return "Format: .caesar teks|3";
    const [txt, sh] = t.split("|"); const s = parseInt(sh) || 0;
    return txt.replace(/[a-z]/gi, (c) => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(b + ((c.charCodeAt(0) - b + s + 26) % 26)); });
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
