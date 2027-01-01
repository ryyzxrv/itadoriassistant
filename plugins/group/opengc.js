/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "opengc",
  alias: ["buka", "opengroup", "bukagroup"],
  category: "group",
  description: "Membuka grup agar semua member bisa chat",
  usage: ".opengc",
  example: ".opengc",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
  isAdmin: true,
  isBotAdmin: true,
};

async function handler(m, { sock }) {
  try {
    const groupMeta = await sock.groupMetadata(m.chat).catch(() => m.groupMetadata);

    if (groupMeta && groupMeta.announce === false) {
      await m.reply(
        `⚠️ *ᴠᴀʟɪᴅᴀsɪ ɢᴀɢᴀʟ*\n\n` +
        `> Grup sudah dalam keadaan \`terbuka\`.\n` +
        `> Semua member sudah bisa mengirim pesan.`
      );
      return;
    }

    await sock.groupSettingUpdate(m.chat, "not_announcement");
    if (sock.store?.groupMetadata?.[m.chat]) {
      sock.store.groupMetadata[m.chat].announce = false;
    }

    const senderNum = String(m.sender || "").split("@")[0].split(":")[0];
    const successMsg = `✅ @${senderNum} telah membuka grup ini\n_Sekarang semua member bisa mengirim pesan_`;
    await m.reply(successMsg, { mentions: [m.sender] });
  } catch (error) {
    await m.reply(
      `❌ *ᴇʀʀᴏʀ*\n\n` +
      `> Gagal membuka grup.\n` +
      `> _${error.message}_`
    );
  }
}

export { pluginConfig as config, handler };
