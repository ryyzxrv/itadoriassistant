/**
 * ★afterread — pesan yang hilang beberapa DETIK setelah dibaca
 * Konversi dari paste Nixellv2: "afterRead (message disappear)"
 * + "custom ephemeral (private message)" (protocolMessage type 3 / EPHEMERAL_SETTING)
 *
 * ★afterread <detik> <teks>     → bot kirim pesan yang auto-hapus <detik> detik
 *                                  setelah DIBACA (bukan setelah dikirim!)
 * ★afterread chat <detik>       → set CHAT ini mode "hilang setelah dibaca"
 *                                  (protocolMessage EPHEMERAL_SETTING + afterReadDuration)
 * ★afterread off                → matiin mode chat
 *
 * ℹ️ Ini mekanisme BEDA dengan ★ephemeral (tangga 60dtk-90hari):
 *    afterReadDuration = durasi bebas per detik (paste aslinya pakai 1-5 detik).
 *    Jadi "2 detik" BISA di jalur ini — silakan tes di HP masing-masing.
 */

import { generateWAMessageFromContent } from "@rexxhayanasidev/elaina-baileys";

const pluginConfig = {
  name: "afterread",
  alias: ["afterread-vo", "sekilas", "afterreadmsg"],
  category: "tools",
  description: "Kirim pesan yang hilang X detik setelah dibaca (durasi bebas, bisa 2 detik)",
  usage: ".afterread <detik> <teks> | .afterread chat <detik> | .afterread off",
  example: ".afterread 5 pesan rahasia",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 1,
  isEnabled: true,
};

async function kirim(cli, jid, content) {
  const msg = await generateWAMessageFromContent(jid, content, {
    userJid: cli.user?.id,
  });
  await cli.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return msg;
}

async function handler(m, { text, conn, sock }) {
  const cli = conn || sock || m.sock;
  if (!cli) return m.reply("⚠️ Socket gak tersedia.");

  try {
    const t = String(text || "").trim();
    const jid = m.chat;

    /* mode chat: setelan per-chat via protocolMessage EPHEMERAL_SETTING(3) */
    if (/^(chat|grup|set)\b/i.test(t)) {
      const detik = parseInt(t.split(/\s+/)[1], 10);
      if (!Number.isFinite(detik) || detik < 1) {
        return m.reply("Format: *★afterread chat <detik>* — contoh: ★afterread chat 30");
      }
      await kirim(cli, jid, {
        protocolMessage: {
          type: 3, // EPHEMERAL_SETTING
          ephemeralExpiration: 0,
          afterReadDuration: detik,
        },
      });
      return m.reply(
        `✅ Mode *hilang setelah dibaca: ${detik} detik* dikirim ke chat ini.\n_Semua pesan baru di chat ini bakal hilang ${detik} detik setelah dibaca penerima._`,
      );
    }

    /* off */
    if (/^(off|mati|matikan)$/i.test(t)) {
      await kirim(cli, jid, {
        protocolMessage: { type: 3, ephemeralExpiration: 0, afterReadDuration: 0 },
      });
      return m.reply("✅ Mode *after-read dimatikan* untuk chat ini.");
    }

    /* default: pesan sekali-lihat dengan durasi bebas */
    const cocok = t.match(/^(\d+)\s*([dsmj]?)\s*([\s\S]+)$/i);
    if (!cocok) {
      return m.reply(
        "Format: *★afterread <detik> <teks>*\nContoh: *★afterread 5 ini rahasia ya*\n\nAtau setelan chat: *★afterread chat 30* / *★afterread off*",
      );
    }
    let detik = parseInt(cocok[1], 10);
    const satuan = (cocok[2] || "").toLowerCase();
    if (satuan === "m") detik *= 60;
    if (satuan === "j" || satuan === "h") detik *= 3600;
    const isi = cocok[3].trim();

    await kirim(cli, jid, {
      extendedTextMessage: {
        text: `👁️ ${isi}`,
        previewType: 0,
        contextInfo: {
          expiration: 0,
          ephemeralSettingTimestamp: Date.now(),
          disappearingMode: { initiator: 0, trigger: 1 },
          afterReadDuration: detik,
        },
        inviteLinkGroupTypeV2: 0,
      },
    });
    return true;
  } catch (e) {
    console.error("[afterread]", e);
    return m.reply("⚠️ *afterread error:* " + (e?.message || e));
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };