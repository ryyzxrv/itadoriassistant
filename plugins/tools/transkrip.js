import axios from "axios";
import FormData from "form-data";
import apiSettings from "../../src/settings/apikey.js";

const MAX_AUDIO_BYTES = 25_000_000;
const pluginConfig = {
  name: "transkrip",
  alias: ["stt", "speechtotext", "transcribe"],
  category: "tools",
  description: "Transkripsikan voice note atau audio ke teks",
  usage: ".transkrip (reply audio)",
  example: ".transkrip (reply voice note)",
  cooldown: 10,
  energi: 2,
  isEnabled: true,
};

function getAudioMessage(message) {
  const quoted = message.quoted || message;
  const mime = quoted.mimetype
    || quoted.message?.[quoted.type]?.mimetype
    || quoted.msg?.mimetype
    || "";
  const isAudio = quoted.isAudio || quoted.type === "audioMessage" || /^audio\//i.test(mime);
  return isAudio ? { quoted, mime: mime || "audio/ogg" } : null;
}

function audioExtension(mime) {
  if (/mpeg|mp3/i.test(mime)) return "mp3";
  if (/wav/i.test(mime)) return "wav";
  if (/mp4|m4a/i.test(mime)) return "m4a";
  if (/webm/i.test(mime)) return "webm";
  return "ogg";
}

function safeErrorMessage(error) {
  const status = error?.response?.status;
  if (status === 401 || status === 403) return "API key Groq tidak valid atau tidak memiliki akses.";
  if (status === 413) return "File audio terlalu besar untuk layanan transkripsi.";
  if (status === 429) return "Batas permintaan Groq tercapai. Coba lagi nanti.";
  if (status >= 500) return "Layanan transkripsi sedang bermasalah. Coba lagi nanti.";
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "Permintaan transkripsi melewati batas waktu.";
  }
  return "Gagal memproses audio. Pastikan formatnya didukung lalu coba lagi.";
}

async function handler(m, { usedPrefix }) {
  const media = getAudioMessage(m);
  const prefix = usedPrefix || m.prefix || ".";
  if (!media) {
    return m.reply(`Reply voice note atau audio dengan ${prefix}transkrip untuk mengubahnya menjadi teks.`);
  }

  const apiKey = apiSettings.APIkey?.groq?.trim();
  if (!apiKey) {
    return m.reply("❌ API key Groq belum diatur. Isi APIkey.groq di src/settings/apikey.js.");
  }

  await m.react("🎤");
  try {
    const audio = await media.quoted.download();
    if (!audio?.length) throw new Error("Audio gagal diunduh atau kosong.");
    if (audio.length > MAX_AUDIO_BYTES) {
      await m.react("❌");
      return m.reply("❌ Ukuran audio melebihi batas 25 MB.");
    }

    const form = new FormData();
    form.append("file", audio, {
      filename: `voice-note.${audioExtension(media.mime)}`,
      contentType: media.mime,
    });
    form.append("model", "whisper-large-v3");
    form.append("language", "id");
    form.append("response_format", "json");

    const { data } = await axios.post(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      form,
      {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${apiKey}`,
        },
        timeout: 60000,
        maxBodyLength: MAX_AUDIO_BYTES + 1024 * 1024,
      },
    );
    const transcript = String(data?.text || "").trim();
    if (!transcript) {
      await m.react("❌");
      return m.reply("❌ Tidak ada ucapan yang terdeteksi pada audio tersebut.");
    }

    await m.react("✅");
    return m.reply(`🎤 *HASIL TRANSKRIPSI*\n\n${transcript}`);
  } catch (error) {
    await m.react("❌");
    console.error("[Transkrip] Request gagal", {
      code: error?.code || null,
      status: error?.response?.status || null,
    });
    return m.reply(`❌ ${safeErrorMessage(error)}`);
  }
}

export { pluginConfig as config, handler };
