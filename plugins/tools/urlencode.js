/**
 * urlencode — Encode URL
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "urlencode",
  alias: ["urlencode-enc"],
  category: "tools",
  description: "Encode URL",
  usage: ".urlencode <teks>",
  example: ".urlencode contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => (t ? encodeURIComponent(t) : "Kirim teks");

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
