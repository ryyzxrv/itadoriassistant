import {
  getKyzzUsage,
  kyzzGet,
  KYZZ_DAILY_LIMIT,
  KYZZ_PER_MINUTE_LIMIT,
} from "../../src/lib/core/kyzz-api.js";

const MAX_REPLY_LENGTH = 3500;

const SERVICES = [
  { command: "stalkbloodstrike", endpoint: "bloodstrike", parameter: "id", title: "BLOOD STRIKE", usage: "<id>", example: "123456789" },
  { command: "stalkchess", endpoint: "chess", parameter: "username", title: "CHESS.COM", usage: "<username>", example: "hikaru" },
  { command: "stalkdiscord", endpoint: "discord", parameter: "id", title: "DISCORD", usage: "<user-id>", example: "123456789012345678" },
  { command: "stalkgngfind", endpoint: "gng/find", parameter: "nickname", title: "GOLD AND GLORY FIND", usage: "<nickname>", example: "PlayerName", allowSpaces: true },
  { command: "stalkgngsearch", endpoint: "gng/search", parameter: "nickname", title: "GOLD AND GLORY SEARCH", usage: "<nickname>", example: "PlayerName", allowSpaces: true },
  { command: "stalkgng", endpoint: "gng/stalk", parameter: "id", title: "GOLD AND GLORY", usage: "<account-id>", example: "123456789" },
  { command: "stalkhsr", endpoint: "hsr", parameter: "uid", title: "HONKAI: STAR RAIL", usage: "<uid>", example: "800000001" },
  { command: "stalkjkt", endpoint: "jkt", parameter: "username", title: "JKT48", usage: "<username>", example: "freya" },
  { command: "stalkminecraft", endpoint: "minecraft", parameter: "username", title: "MINECRAFT", usage: "<username>", example: "Notch" },
  { command: "stalkpinterest", endpoint: "pinterest", parameter: "username", title: "PINTEREST", usage: "<username>", example: "pinterest" },
  { command: "stalkpubg", endpoint: "pubg", parameter: "id", title: "PUBG MOBILE", usage: "<character-id>", example: "123456789" },
  { command: "stalksteam", endpoint: "steam", parameter: "username", title: "STEAM", usage: "<username>", example: "gaben" },
  { command: "stalkstumble", endpoint: "stumble/profile", parameter: "id", title: "STUMBLE GUYS", usage: "<user-id>", example: "123456789" },
  { command: "stalkstumbleranked", endpoint: "stumble/ranked", parameter: "id", title: "STUMBLE GUYS RANKED", usage: "<user-id>", example: "123456789" },
  { command: "stalkstumblesearch", endpoint: "stumble/search", parameter: "username", title: "STUMBLE GUYS SEARCH", usage: "<username>", example: "PlayerName" },
  { command: "stalksupersusprofile", endpoint: "supersus/profile", parameter: "id", title: "SUPER SUS PROFILE", usage: "<space-id>", example: "123456789" },
  { command: "stalksupersussearch", endpoint: "supersus/search", parameter: "id", title: "SUPER SUS SEARCH", usage: "<space-id>", example: "123456789" },
  { command: "stalksupersus", endpoint: "supersus/stalk", parameter: "id", title: "SUPER SUS STALK", usage: "<space-id>", example: "123456789" },
  { command: "stalktelegramchannel", endpoint: "telegram-channel", parameter: "username", title: "TELEGRAM CHANNEL", usage: "<username>", example: "telegram" },
  { command: "stalktelegramgroup", endpoint: "telegram-group", parameter: "username", title: "TELEGRAM GROUP", usage: "<username>", example: "telegramgroup" },
  { command: "stalktiktokrepost", endpoint: "tiktok-repost", parameter: "username", title: "TIKTOK REPOST", usage: "<username> [semua]", example: "tiktok false" },
  { command: "stalktiktokv2", endpoint: "tiktok-v2", parameter: "username", title: "TIKTOK V2", usage: "<username>", example: "tiktok" },
  { command: "stalktwitch", endpoint: "twitch", parameter: "username", title: "TWITCH", usage: "<username>", example: "shroud" },
  { command: "stalkwac", endpoint: "wa-sl-stalk", parameter: "url", title: "WHATSAPP CHANNEL", usage: "<link-channel>", example: "https://whatsapp.com/channel/...", normalize: normalizeWhatsAppChannel },
  { command: "stalkxnxx", endpoint: "xnxx", parameter: "username", title: "XNXX", usage: "<username>", example: "modelname" },
];

const serviceByCommand = new Map(SERVICES.map((service) => [service.command, service]));

const pluginConfig = {
  name: [...SERVICES.map(({ command }) => command), "stalkhelp", "stalkquota"],
  alias: [],
  category: "stalker",
  description: "Stalk profil publik melalui KyzzAPI",
  usage: ".stalkhelp",
  example: ".stalkminecraft Notch",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function normalizeWhatsAppChannel(input) {
  const match = input.match(/(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i);
  return match ? `https://whatsapp.com/channel/${match[1]}` : "";
}

function displayValue(value, depth = 0) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (typeof value === "number") return value.toLocaleString("id-ID");
  if (typeof value === "string") {
    const text = value.replace(/\s+/g, " ").trim();
    return text.length > 200 ? `${text.slice(0, 199)}…` : text;
  }
  if (Array.isArray(value)) {
    if (!value.length) return "Kosong";
    return value.slice(0, 5).map((item) => displayValue(item, depth + 1)).join("; ");
  }
  if (typeof value === "object") {
    if (depth >= 2) return "(detail)";
    return Object.entries(value)
      .filter(([key]) => !/(^raw$|apikey|token|password|secret|cookie|authorization|headers)/i.test(key))
      .slice(0, 6)
      .map(([key, item]) => `${label(key)}: ${displayValue(item, depth + 1)}`)
      .join(" · ") || "-";
  }
  return String(value);
}

function label(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function unwrap(payload) {
  let value = payload;
  for (let depth = 0; depth < 4; depth += 1) {
    if (!value || typeof value !== "object" || Array.isArray(value)) break;
    const key = ["data", "result", "results", "items"]
      .find((candidate) => value[candidate] !== undefined);
    if (!key) break;
    value = value[key];
  }
  return value;
}

function formatData(payload, title) {
  const data = unwrap(payload);
  if (Array.isArray(data)) {
    if (!data.length) return `❌ Tidak ada data untuk *${title}*.`;
    return `Ditemukan ${data.length} data:\n\n${data.slice(0, 10)
      .map((item, index) => `*${index + 1}.* ${displayValue(item)}`)
      .join("\n")}`;
  }
  if (!data || typeof data !== "object") {
    return `❌ API tidak mengembalikan data yang bisa ditampilkan untuk *${title}*.`;
  }

  const fields = Object.entries(data)
    .filter(([key, value]) => value !== undefined && value !== null && !/(^raw$|apikey|token|password|secret|cookie|authorization|headers)/i.test(key))
    .slice(0, 24)
    .map(([key, value]) => `• ${label(key)}: ${displayValue(value)}`);
  return fields.length ? fields.join("\n") : `API tidak mengembalikan detail untuk *${title}*.`;
}

function findImageUrl(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 4) return "";
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string" && /(avatar|profile.?pic|profile.?image|photo|picture)/i.test(key)) {
      try {
        if (new URL(item).protocol === "https:") return item;
      } catch {
        continue;
      }
    }
    if (item && typeof item === "object") {
      const nested = findImageUrl(item, depth + 1);
      if (nested) return nested;
    }
  }
  return "";
}

function helpText(prefix) {
  return [
    "🔎 *STALKER KYZZAPI*",
    "",
    ...SERVICES.map((service) => `• ${prefix}${service.command} ${service.usage}`),
    `• ${prefix}stalkquota — cek kuota lokal`,
    "",
    `Contoh: ${prefix}stalkminecraft Notch`,
    `TikTok repost: ${prefix}stalktiktokrepost username true untuk semua halaman.`,
  ].join("\n");
}

async function handler(m, { sock, text = "", prefix = ".", command = "" }) {
  const invokedCommand = String(command || m.command || "").toLowerCase();
  const input = String(text).trim();

  if (invokedCommand === "stalkhelp") return m.reply(helpText(prefix));
  if (invokedCommand === "stalkquota") {
    const usage = getKyzzUsage();
    return m.reply(
      `📊 *KUOTA KYZZ API (LOKAL)*\n\n` +
      `Hari ini: ${usage.dailyCount}/${KYZZ_DAILY_LIMIT} request\n` +
      `Menit berjalan: ${usage.minuteCount}/${KYZZ_PER_MINUTE_LIMIT} request\n` +
      `Tanggal reset: ${usage.nextReset}\n` +
      `API key: ${usage.keyConfigured ? "terkonfigurasi" : "belum diatur"}\n\n` +
      `_Hitungan ini mencakup command KyzzAPI di bot ini._`,
    );
  }

  const service = serviceByCommand.get(invokedCommand);
  if (!service) return;
  if (!input) {
    return m.reply(`Format: ${prefix}${service.command} ${service.usage}\nContoh: ${prefix}${service.command} ${service.example}`);
  }

  const tokens = input.split(/\s+/);
  let value = service.allowSpaces ? input : tokens[0];
  if (service.command === "stalktiktokrepost") value = tokens[0].replace(/^@/, "");
  if (service.command === "stalkwac") value = service.normalize(input);
  if (!value) {
    return m.reply(`Input tidak valid.\nFormat: ${prefix}${service.command} ${service.usage}`);
  }
  if (service.parameter === "username") value = value.replace(/^@/, "");

  const params = { [service.parameter]: value };
  if (service.command === "stalktiktokrepost") {
    const allPages = tokens[1]?.toLowerCase();
    params.semua = allPages === "true" || allPages === "ya" ? true : false;
  }

  await m.react("⏳");
  try {
    const payload = await kyzzGet(`stalker/${service.endpoint}`, params);
    const body = formatData(payload, service.title);
    const caption = `🔎 *${service.title}*\n\n${body}`.slice(0, MAX_REPLY_LENGTH);
    const imageUrl = findImageUrl(payload);
    await m.react("✅");
    if (imageUrl && sock?.sendMessage) {
      try {
        return await sock.sendMessage(m.chat, { image: { url: imageUrl }, caption }, { quoted: m.raw || m });
      } catch (error) {
        console.warn("[Kyzz Stalker] Gagal mengirim gambar profil:", error?.code || "SEND_FAILED");
      }
    }
    return m.reply(caption);
  } catch (error) {
    await m.react("❌");
    console.error("[Kyzz Stalker] API request failed", { code: error?.code || null });
    return m.reply(`❌ ${error?.message || "Gagal menghubungi KyzzAPI."}`);
  }
}

export { pluginConfig as config, handler };
