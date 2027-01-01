/**
 * urldecode — Decode URL
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "urldecode",
  alias: ["dec"],
  category: "tools",
  description: "Decode URL",
  usage: ".urldecode <teks>",
  example: ".urldecode contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => { if (!t) return "Kirim URL encoded"; try { return decodeURIComponent(t); } catch { return "URL tidak valid"; } };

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
