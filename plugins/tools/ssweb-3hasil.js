import { isIP } from "node:net";
import { ItadoriRuntime } from "../../src/lib/system/bridge.js";

const webScreenshot = ItadoriRuntime.webScreenshot;
const devices = ["desktop_fhd", "tablet", "mobile"];

const pluginConfig = {
  name: "ssweb-3hasil",
  alias: ["ssweb3", "sswebtiga"],
  category: "tools",
  description: "Ambil screenshot website dalam tiga ukuran perangkat",
  usage: ".ssweb-3hasil <url>",
  example: ".ssweb-3hasil https://example.com",
  cooldown: 20,
  energi: 3,
  isEnabled: true,
};

function normalizePublicUrl(input) {
  let value = input.trim();
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("URL website tidak valid.");
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("URL harus menggunakan HTTP atau HTTPS.");
  }
  if (url.username || url.password) throw new Error("URL dengan kredensial tidak didukung.");
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")
    || hostname.endsWith(".local") || hostname.endsWith(".internal")
    || hostname.endsWith(".test")) {
    throw new Error("URL harus mengarah ke website publik.");
  }

  if (isIP(hostname)) throw new Error("Gunakan nama domain publik, bukan alamat IP.");

  return url.toString();
}

async function handler(m, { sock, text = "", reply }) {
  if (!text.trim()) return reply("Masukkan URL website, contoh: .ssweb-3hasil https://example.com");

  let url;
  try {
    url = normalizePublicUrl(text);
  } catch (error) {
    return reply(`❌ ${error.message}`);
  }

  await reply("⏳ Mengambil screenshot versi desktop, tablet, dan mobile...");
  const results = await Promise.allSettled(
    devices.map(async (device) => ({
      device,
      imageUrl: await webScreenshot(url, device),
    })),
  );
  const succeeded = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  for (const result of succeeded) {
    await sock.sendMessage(m.chat, {
      image: { url: result.imageUrl },
      caption: `🌐 ${url}\n📱 Tampilan: ${result.device}`,
    }, { quoted: m });
  }

  const failed = results.length - succeeded.length;
  if (failed > 0) {
    console.error("[ssweb-3hasil] Screenshot gagal", { failed, host: new URL(url).hostname });
    await reply(succeeded.length
      ? `⚠️ Berhasil mengirim ${succeeded.length} dari 3 screenshot.`
      : "❌ Gagal mengambil screenshot. Coba lagi nanti.");
  }
}

export { pluginConfig as config, handler };
