import axios from "axios";
import { uploadImage } from "../../src/lib/data/data-uploader.js";
import { getApiKey } from "../../src/lib/core/apikeys.js";

const config = {
  name: "meituhd",
  alias: ["uhd", "aiuhd", "meitu"],
  category: "tools",
  description: "Pertajam & perbesar foto pakai AI (Meitu UHD)",
  usage: ".meituhd (reply gambar)",
  example: ".meituhd",
  cooldown: 15,
  energi: 1,
  isEnabled: true,
};

const API = "https://kyzz-api.vercel.app/api/hd-v2";

async function meituUhd(imageUrl) {
  const apikey = getApiKey("kyzz");
  const { data } = await axios.get(API, {
    params: { aksi: "uhd", url: imageUrl, ...(apikey && { apikey }) },
    timeout: 30000,
  });
  if (!data?.status || !data?.result?.urlHasil) {
    throw new Error(data?.message || "Scraper gagal memproses gambar");
  }
  return data.result;
}

async function handler(m, { sock }) {
  const img = m.isImage || (m.quoted && m.quoted.type === "imageMessage");

  if (!img) {
    return m.reply(
      `*🪄 MEITU UHD*\n> Reply gambar yang mau dipertajam/diperbesar\n\n\`\`\`${m.prefix}meituhd\`\`\`\n\n` +
        `_Catatan: mode lain (super-hd, portrait, color, night, dll) dari scraper ini butuh API key berbayar kyzz-api, jadi belum dipasang di sini._`,
    );
  }

  await m.react("🕕");

  try {
    const buffer = m.quoted?.isMedia ? await m.quoted.download() : await m.download();
    const imageUrl = await uploadImage(buffer, "meitu.jpg");
    const result = await meituUhd(imageUrl);

    await sock.sendMessage(
      m.chat,
      {
        image: { url: result.urlHasil },
        caption:
          `✅ *BERHASIL*\n\n` +
          `» Mode : ${result.label || "ai uhd"}\n` +
          `» Dimensi : ${result.lebar}x${result.tinggi}\n` +
          `» Ukuran : ${(result.ukuranByte / 1024).toFixed(0)} KB`,
      },
      { quoted: m },
    );
    await m.react("✅");
  } catch (err) {
    await m.react("❌");
    const unauthorized = err.response?.status === 401;
    throw unauthorized
      ? `❌ Gagal memproses gambar.\n> _API key kyzz belum/tidak valid. Set dulu pakai .setapikey kyzz <key>_`
      : `❌ Gagal memproses gambar.\n> _${err.message || "Scraper sedang bermasalah, coba lagi nanti."}_`;
  }
}

export { config, handler };
