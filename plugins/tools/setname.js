const pluginConfig = {
  name: "setname",
  alias: ["setbotnama"],
  category: "tools",
  description: "Ubah nama profil WhatsApp bot",
  usage: ".setname <nama baru>",
  example: ".setname Itadori Assistant",
  isOwner: true,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock, text = "" }) {
  const name = text.trim();
  if (!name) return m.reply(`Masukkan nama baru.\nContoh: ${m.prefix || "."}setname Itadori Assistant`);
  if (name.length > 25) return m.reply("❌ Nama profil bot maksimal 25 karakter.");

  try {
    await sock.updateProfileName(name);
    return m.reply(`✅ Nama profil bot berhasil diubah menjadi *${name}*.`);
  } catch (error) {
    console.error("[setname] Gagal memperbarui nama profil", {
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return m.reply(`❌ Gagal mengubah nama profil: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
