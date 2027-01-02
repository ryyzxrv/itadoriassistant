/**
 * base64decode — Decode base64 ke teks
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "base64decode",
  alias: ["base64decode-b64dec"],
  category: "tools",
  description: "Decode base64 ke teks",
  usage: ".base64decode <teks>",
  example: ".base64decode contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = (t) => {
    if (!t) return "Kirim string base64";
    try { return Buffer.from(t, "base64").toString("utf8") || "(kosong)"; } catch { return "Base64 tidak valid"; }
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
