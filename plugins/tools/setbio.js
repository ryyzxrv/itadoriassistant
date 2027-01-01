const pluginConfig = {
  name: "setbio",
  alias: ["setbiobot", "setstatus", "setabout"],
  category: "tools",
  description: "Ubah bio/status WhatsApp bot",
  usage: ".setbio <bio baru|clear>",
  example: ".setbio Online 24/7",
  isOwner: true,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock, text = "" }) {
  const input = text.trim();
  if (!input) return m.reply(`Masukkan bio baru atau \`clear\`.\nContoh: ${m.prefix || "."}setbio Online 24/7`);
  const bio = input.toLowerCase() === "clear" ? "" : input;
  if (bio.length > 139) return m.reply("❌ Bio profil bot maksimal 139 karakter.");

  try {
    await sock.updateProfileStatus(bio);
    return m.reply(bio ? "✅ Bio profil bot berhasil diperbarui." : "✅ Bio profil bot berhasil dihapus.");
  } catch (error) {
    console.error("[setbio] Gagal memperbarui bio profil", {
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return m.reply(`❌ Gagal mengubah bio profil: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
