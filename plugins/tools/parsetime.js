/**
 * parsetime — Tampilkan waktu saat ini (server)
 * Filler plugin v6 free (non-esensial: util teks / fun / info / kalkulator mini).
 */
const pluginConfig = {
  name: "parsetime",
  alias: ["jam"],
  category: "tools",
  description: "Tampilkan waktu saat ini (server)",
  usage: ".parsetime <teks>",
  example: ".parsetime contoh",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const compute = () => `🕒 ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}`;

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
