import axios from "axios";
import { isIP } from "node:net";

const API_URL = "https://api-faa.my.id/faa/track-ip";

const pluginConfig = {
  name: "trackip",
  alias: ["ip", "lacakip"],
  category: "tools",
  description: "Melacak informasi umum alamat IP",
  usage: ".trackip <ip>",
  example: ".trackip 8.8.8.8",
  isOwner: false,
  isPremium: true,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function display(value) {
  if (value === undefined || value === null || value === "") return "-";
  return String(value);
}

function getApiData(responseData) {
  if (!responseData || typeof responseData !== "object" || Array.isArray(responseData)) {
    throw new Error("Respons API tidak valid.");
  }
  const data = responseData.data ?? responseData.result ?? responseData;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Respons API tidak berisi data IP.");
  }
  if (data.status === false || data.success === false) {
    throw new Error(data.message || data.error || "API gagal mencari informasi IP.");
  }
  if (!isIP(String(data.ip || ""))) {
    throw new Error("API tidak menemukan informasi untuk IP tersebut.");
  }
  return data;
}

function makeResult(data) {
  const ip = display(data.ip);
  const country = display(data.negara);
  const countryCode = display(data.kode_negara);
  const city = display(data.kota);
  const region = display(data.region);
  const latitude = display(data.latitude);
  const longitude = display(data.longitude);
  const coordinates =
    latitude !== "-" && longitude !== "-" ? `${latitude}, ${longitude}` : "-";
  const mapsUrl =
    typeof data.google_maps === "string" && /^https?:\/\//i.test(data.google_maps)
      ? data.google_maps
      : coordinates !== "-"
        ? `https://www.google.com/maps?q=${encodeURIComponent(coordinates)}`
        : "-";

  const lines = [
    "🔎 *INFORMASI ALAMAT IP*",
    "",
    `🌐 IP: ${ip}`,
    `🌍 Negara: ${country}${countryCode !== "-" ? ` (${countryCode})` : ""}`,
    `📍 Region/Kota: ${[region, city].filter((value) => value !== "-").join(", ") || "-"}`,
    `🏢 ISP: ${display(data.isp)}`,
    `🏷️ Organisasi: ${display(data.organisasi)}`,
    `📌 Koordinat: ${coordinates}`,
    `🏛️ Ibu kota: ${display(data.ibu_kota)}`,
    `🗺️ Peta: ${mapsUrl}`,
  ];
  if (typeof data.bendera === "string" && /^https?:\/\//i.test(data.bendera)) {
    lines.push(`🏳️ Bendera: ${data.bendera}`);
  }
  lines.push("", "_Pakai tombol untuk menyalin. Jika tombol tidak tampil, tekan-tahan teks untuk menyalin manual._");

  const copySummary = [
    `IP: ${ip}`,
    `Negara: ${country}${countryCode !== "-" ? ` (${countryCode})` : ""}`,
    `Region/Kota: ${[region, city].filter((value) => value !== "-").join(", ") || "-"}`,
    `ISP: ${display(data.isp)}`,
    `Organisasi: ${display(data.organisasi)}`,
    `Koordinat: ${coordinates}`,
    `Peta: ${mapsUrl}`,
  ].join("\n");

  return {
    text: lines.join("\n"),
    ip,
    copySummary,
  };
}

async function handler(m, { sock, conn, text, usedPrefix, command }) {
  const ip = String(text || "").trim();
  const prefix = usedPrefix || ".";
  if (!ip) {
    return m.reply(`Masukkan alamat IPv4 atau IPv6.\nContoh: ${prefix}${command || "trackip"} 8.8.8.8`);
  }
  if (!isIP(ip)) {
    return m.reply("❌ Format IP tidak valid. Masukkan alamat IPv4 atau IPv6 yang lengkap.");
  }

  const client = sock || conn;
  if (!client?.sendMessage) {
    return m.reply("❌ Fitur pengiriman pesan sedang tidak tersedia.");
  }

  try {
    const response = await axios.get(`${API_URL}?ip=${encodeURIComponent(ip)}`, {
      timeout: 10000,
      headers: { Accept: "application/json" },
    });
    const result = makeResult(getApiData(response.data));
    const interactiveButtons = [
      {
        name: "cta_copy",
        buttonParamsJson: JSON.stringify({
          display_text: "📋 Salin IP",
          copy_code: result.ip,
        }),
      },
      {
        name: "cta_copy",
        buttonParamsJson: JSON.stringify({
          display_text: "📄 Salin Ringkasan",
          copy_code: result.copySummary,
        }),
      },
    ];

    try {
      await client.sendMessage(
        m.chat,
        { text: result.text, interactiveButtons },
        { quoted: m },
      );
    } catch (buttonError) {
      console.warn("[trackip] Tombol salin tidak terkirim:", buttonError?.message || buttonError);
      await client.sendMessage(m.chat, { text: result.text }, { quoted: m });
    }
  } catch (error) {
    console.error("[trackip] Gagal mengambil informasi IP:", error);
    const message = error.response
      ? "API gagal mengambil informasi untuk IP tersebut."
      : error.code === "ECONNABORTED"
        ? "Permintaan ke layanan pelacak IP melewati batas waktu. Coba lagi nanti."
        : error.message === "Respons API tidak valid." ||
            error.message === "Respons API tidak berisi data IP." ||
            error.message === "API tidak menemukan informasi untuk IP tersebut."
          ? error.message
          : "Tidak dapat mengambil informasi IP saat ini. Coba lagi nanti.";
    return m.reply(`❌ ${message}`);
  }
}

export { pluginConfig as config, handler };
