import { getApiKey, setApiKey, listApiKeys } from "../../src/lib/core/apikeys.js";

const config = {
  name: "setapikey",
  alias: ["apikey", "setapi"],
  category: "owner",
  description: "Lihat/atur API key fitur-fitur yang butuh key eksternal",
  usage: ".setapikey [nama] [value/hapus]",
  example: ".setapikey kyzz abc123xyz",
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const [name, ...rest] = m.args || [];

  if (!name) {
    const list = listApiKeys();
    const lines = list
      .map((k) => `${k.hasValue ? "✅" : "❌"} *${k.name}* ${k.hasValue ? `(${k.preview}${k.source === "setapikey" ? ", diset manual" : ", bawaan"})` : "(kosong)"}`)
      .join("\n");
    return m.reply(
      `🔑 *DAFTAR API KEY*\n\n${lines}\n\n` +
        `» Set: \`${m.prefix}setapikey <nama> <value>\`\n` +
        `» Hapus override: \`${m.prefix}setapikey <nama> hapus\`\n\n` +
        `_Perubahan langsung aktif, nggak perlu restart bot._`,
    );
  }

  const value = rest.join(" ").trim();
  if (!value) {
    const current = getApiKey(name);
    return m.reply(current ? `🔑 *${name}*: ...${current.slice(-4)}` : `❌ Key *${name}* belum diisi.`);
  }

  if (value.toLowerCase() === "hapus") {
    setApiKey(name, null);
    return m.reply(`🗑️ Override *${name}* dihapus. Balik ke bawaan dari config.js (kalau ada).`);
  }

  setApiKey(name, value);
  return m.reply(`✅ Key *${name}* disimpan.\n> Langsung aktif, nggak perlu restart.`);
}

export { config, handler };
