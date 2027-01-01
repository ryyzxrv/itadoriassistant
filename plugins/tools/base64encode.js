/**
 * base64encode — Encode teks ke base64
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "base64encode",
  alias: ["b64"],
  category: "tools",
  description: "Encode teks ke base64",
  usage: ".base64encode <teks>",
  example: ".base64encode contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => (t ? Buffer.from(t, "utf8").toString("base64") : "Kirim teks");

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
