import { kyzzGet } from "../../src/lib/core/kyzz-api.js";

const pluginConfig = {
  name: "stalkch",
  alias: [],
  category: "stalker",
  description: "Lihat informasi WhatsApp Channel",
  usage: ".stalkch <link-channel>",
  example: ".stalkch https://whatsapp.com/channel/...",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function normalizeChannel(input) {
  const value = String(input || "").trim().replace(/^<|>$/g, "");
  const match = value.match(/(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]{10,60})/i);
  if (match) return `https://whatsapp.com/channel/${match[1]}`;
  if (/^[A-Za-z0-9_-]{10,60}$/.test(value)) {
    return `https://whatsapp.com/channel/${value}`;
  }
  return "";
}

function getData(payload) {
  let data = payload;
  for (let depth = 0; depth < 3; depth += 1) {
    if (!data || typeof data !== "object" || Array.isArray(data)) break;
    const key = ["data", "result", "channel"].find((candidate) => data[candidate] !== undefined);
    if (!key) break;
    data = data[key];
  }
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
}

function getText(data, keys) {
  const value = keys.map((key) => data[key]).find((item) => typeof item === "string" && item.trim());
  return value ? value.trim() : "";
}

async function handler(m, { sock, text = "", args = [], prefix = "." }) {
  const channelUrl = normalizeChannel(text || args[0]);
  if (!channelUrl) {
    return m.reply(`Format: ${prefix}stalkch <link-channel>\nContoh: ${prefix}stalkch https://whatsapp.com/channel/...`);
  }

  await m.react("⏳");
  try {
    const payload = await kyzzGet("stalker/wa-sl-stalk", { url: channelUrl });
    const info = getData(payload);
    const name = getText(info, ["name", "title", "channelName", "channel_name"]) || "WhatsApp Channel";
    const description = getText(info, ["description", "desc", "about", "bio"]);
    const followers = info.followers ?? info.subscribers ?? info.memberCount ?? info.members;
    const type = getText(info, ["type", "category"]) || "Channel";
    const verified = info.verified === true || info.is_verified === true;
    const image = getText(info, ["image", "imageUrl", "image_url", "avatar", "photo", "picture"]);
    const lines = [
      `📡 *INFO SALURAN*`,
      ``,
      `Nama: ${name}`,
      `Pengikut: ${followers ?? "-"}`,
      `Tipe: ${type}`,
      `Status: ${verified ? "✅ Terverifikasi" : "Tidak terverifikasi"}`,
      `Link: ${channelUrl}`,
    ];
    if (description) lines.push("", `Deskripsi: ${description.slice(0, 700)}`);
    const caption = lines.join("\n");
    await m.react("✅");

    if (image && /^https:\/\//i.test(image) && sock?.sendMessage) {
      try {
        return await sock.sendMessage(
          m.chat,
          { image: { url: image }, caption },
          { quoted: m.raw || m },
        );
      } catch (error) {
        console.warn("[Stalk Channel] Gagal mengirim gambar:", error?.code || "SEND_FAILED");
      }
    }
    return m.reply(caption);
  } catch (error) {
    await m.react("❌");
    console.error("[Stalk Channel] API request failed", { code: error?.code || null });
    return m.reply(`❌ ${error?.message || "Gagal mengambil informasi channel."}`);
  }
}

export { pluginConfig as config, handler };
