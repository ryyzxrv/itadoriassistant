/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "closegc",
  alias: ["tutup", "closegroup", "tutupgroup"],
  category: "group",
  description: "Menutup grup agar hanya admin yang bisa chat",
  usage: ".closegc",
  example: ".closegc",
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

    if (groupMeta && groupMeta.announce === true) {
      await m.reply(
        `⚠️ *ᴠᴀʟɪᴅᴀsɪ ɢᴀɢᴀʟ*\n\n` +
        `> Grup sudah dalam keadaan \`tertutup\`.\n` +
        `> Hanya admin yang bisa mengirim pesan.`
      );
      return;
    }

    await sock.groupSettingUpdate(m.chat, "announcement");
    if (sock.store?.groupMetadata?.[m.chat]) {
      sock.store.groupMetadata[m.chat].announce = true;
    }

    const senderNum = String(m.sender || "").split("@")[0].split(":")[0];
    const successMsg = `🔒 @${senderNum} telah menutup grup ini\n_Sekarang hanya admin yang bisa mengirim pesan_`;
    await m.reply(successMsg, { mentions: [m.sender] });
  } catch (error) {
    await m.reply(
      `❌ *ᴇʀʀᴏʀ*\n\n` +
      `> Gagal menutup grup.\n` +
      `> _${error.message}_`
    );
  }
}

export { pluginConfig as config, handler };
