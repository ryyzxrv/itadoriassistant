import axios from "axios";
import apiSettings from "../../src/settings/apikey.js";

const MAX_PASTE_CHARS = 500_000;
const pluginConfig = {
  name: "pastebin",
  alias: ["paste", "pb"],
  category: "tools",
  description: "Unggah teks sebagai Pastebin tidak tercantum",
  usage: ".pastebin <teks> atau reply teks",
  example: ".pastebin console.log('Hello')",
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

function getPasteText(message, text, args) {
  const quoted = message.quoted;
  const quotedText = quoted?.text || quoted?.body || quoted?.caption;
  return String(quotedText || text || (args || []).join(" ") || "").trim();
}

async function handler(m, { sock, text = "", args = [] }) {
  const pasteText = getPasteText(m, text, args);
  if (!pasteText) {
    return m.reply(`Kirim teks atau reply teks dengan ${m.prefix || "."}pastebin.`);
  }
  if (pasteText.length > MAX_PASTE_CHARS) {
    return m.reply("❌ Maksimal teks Pastebin adalah 500.000 karakter.");
  }

  const apiKey = apiSettings.APIkey?.pastebin?.trim();
  if (!apiKey) {
    return m.reply("❌ API key Pastebin belum diatur. Isi APIkey.pastebin di src/settings/apikey.js.");
  }

  const name = `Paste - ${(m.pushName || "User").replace(/[\r\n]/g, " ").slice(0, 60)}`;
  const body = new URLSearchParams({
    api_dev_key: apiKey,
    api_option: "paste",
    api_paste_code: pasteText,
    api_paste_name: name,
    api_paste_private: "1",
  });

  await m.react("📋");
  try {
    const { data } = await axios.post("https://pastebin.com/api/api_post.php", body.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 15000,
      responseType: "text",
    });
    const url = String(data || "").trim();
    if (!/^https:\/\/pastebin\.com\/[a-z0-9]+$/i.test(url)) {
      throw new Error("Pastebin menolak permintaan atau API key tidak valid.");
    }

    await sock.sendMessage(m.chat, {
      text: `✅ *Pastebin berhasil dibuat*\n\n🔗 ${url}\n🔒 Visibilitas: unlisted`,
    }, { quoted: m });
    await m.react("✅");
  } catch (error) {
    await m.react("❌");
    console.error("[pastebin] Upload gagal", {
      code: error?.code || null,
      status: error?.response?.status || null,
    });
    return m.reply(`❌ Gagal mengunggah Pastebin: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
