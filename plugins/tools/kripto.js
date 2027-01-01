import { kyzzGet } from "../../src/lib/core/kyzz-api.js";

const pluginConfig = {
  name: "kripto",
  alias: ["coin", "crypto", "hargakripto"],
  category: "tools",
  description: "Cek harga kripto real-time dari KyzzAPI",
  usage: ".kripto [simbol atau nama koin]",
  example: ".kripto btc",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function unwrap(payload) {
  let value = payload;
  for (let depth = 0; depth < 4; depth += 1) {
    if (!value || typeof value !== "object" || Array.isArray(value)) break;
    const key = ["data", "result", "results", "coins", "prices"]
      .find((candidate) => value[candidate] !== undefined);
    if (!key) break;
    value = value[key];
  }
  return value;
}

function formatPrice(value) {
  if (typeof value === "number") return value.toLocaleString("id-ID", { maximumFractionDigits: 8 });
  if (typeof value === "string") return value.slice(0, 200);
  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([key, item]) => item !== undefined && item !== null
        && !/(apikey|token|password|secret|authorization)/i.test(key))
      .slice(0, 12)
      .map(([key, item]) => `${key.replace(/_/g, " ")}: ${formatPrice(item)}`)
      .join("\n");
  }
  return "-";
}

async function handler(m, { text = "", reply }) {
  const coin = text.trim();
  if (coin.length > 100) return reply("Nama atau simbol koin maksimal 100 karakter.");

  try {
    const payload = await kyzzGet("tools/crypto", coin ? { coin } : {});
    const data = unwrap(payload);
    if (Array.isArray(data)) {
      if (!data.length) return reply("Tidak ada harga koin yang ditemukan.");
      return reply(`🪙 *HARGA KRIPTO*\n\n${data.slice(0, 10)
        .map((item) => `• ${formatPrice(item)}`)
        .join("\n\n")}`);
    }
    if (!data || typeof data !== "object") {
      return reply(`🪙 *HARGA KRIPTO*\n\n${formatPrice(data)}`);
    }

    const lines = Object.entries(data)
      .filter(([key, value]) => value !== undefined && value !== null
        && !/(apikey|token|password|secret|authorization)/i.test(key))
      .slice(0, 20)
      .map(([key, value]) => `• ${key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ")}: ${formatPrice(value)}`);
    return reply(lines.length
      ? `🪙 *HARGA KRIPTO*\n\n${lines.join("\n")}\n\n_Harga dapat berubah sewaktu-waktu; bukan saran investasi._`
      : "Tidak ada data harga kripto yang dapat ditampilkan.");
  } catch (error) {
    console.error("[kripto] KyzzAPI request failed", {
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return reply(`❌ Gagal mengambil harga kripto: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
