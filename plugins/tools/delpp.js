const pluginConfig = {
  name: "delpp",
  alias: ["delprofilebot", "delppbot", "hapusppbot"],
  category: "tools",
  description: "Hapus foto profil WhatsApp bot",
  usage: ".delpp",
  example: ".delpp",
  isOwner: true,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const botJid = sock.user?.id;
  if (!botJid) return m.reply("❌ JID akun bot tidak tersedia.");

  try {
    await sock.removeProfilePicture(botJid);
    return m.reply("✅ Foto profil bot berhasil dihapus.");
  } catch (error) {
    console.error("[delpp] Gagal menghapus foto profil", {
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return m.reply(`❌ Gagal menghapus foto profil: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
