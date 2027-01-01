import {
  getKyzzUsage,
  kyzzGet,
  kyzzPost,
  KYZZ_DAILY_LIMIT,
  KYZZ_PER_MINUTE_LIMIT,
} from "../../src/lib/core/kyzz-api.js";
import { isIP } from "node:net";

const HASH_ALGORITHMS = new Set(["md5", "sha1", "sha256", "sha512"]);
const CODE_TYPES = new Set(["json", "html", "css", "javascript", "js"]);
const MAX_CODE_LENGTH = 100_000;
const MAX_REPLY_LENGTH = 3500;

const COMMANDS = ["comparedevice", "infonegara", "hashgen", "codebeautify", "shortlink", "kodepost", "kyzztools", "kyzzquota"];
const pluginConfig = {
  name: COMMANDS,
  alias: [],
  category: "tools",
  description: "Utilitas KyzzAPI: banding HP, info negara, hash, format kode, dan shortlink",
  usage: ".kyzztools",
  example: ".comparedevice Samsung Galaxy A55 | Xiaomi Redmi Note 13",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function unwrap(payload) {
  let value = payload;
  for (let depth = 0; depth < 4; depth += 1) {
    if (!value || typeof value !== "object" || Array.isArray(value)) break;
    const key = ["data", "result", "results", "output", "formatted"]
      .find((candidate) => value[candidate] !== undefined);
    if (!key) break;
    value = value[key];
  }
  return value;
}

function label(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function stringifyValue(value) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim().slice(0, 500);
  if (typeof value === "number") return value.toLocaleString("id-ID");
  return JSON.stringify(value, null, 2).slice(0, 1500);
}

function formatResult(payload, title) {
  const data = unwrap(payload);
  if (typeof data === "string") return `🧰 *${title}*\n\n${data}`;
  if (Array.isArray(data)) {
    if (!data.length) return `Tidak ada hasil untuk *${title}*.`;
    return `🧰 *${title}*\n\n${data.slice(0, 12)
      .map((item, index) => `${index + 1}. ${stringifyValue(item)}`)
      .join("\n")}`;
  }
  if (!data || typeof data !== "object") {
    return `❌ API tidak mengembalikan hasil untuk *${title}*.`;
  }
  const fields = Object.entries(data)
    .filter(([key, value]) => value !== undefined && value !== null
      && !/(apikey|token|password|secret|cookie|authorization|headers)/i.test(key))
    .slice(0, 24)
    .map(([key, value]) => `• ${label(key)}: ${stringifyValue(value)}`);
  return fields.length
    ? `🧰 *${title}*\n\n${fields.join("\n")}`
    : `API tidak mengembalikan detail untuk *${title}*.`;
}

function getTextOutput(payload) {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return "";
  for (const key of ["formatted", "formattedCode", "code", "output", "result", "data"]) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value;
    if (value && typeof value === "object") {
      const nested = getTextOutput(value);
      if (nested) return nested;
    }
  }
  return "";
}

function parsePublicUrl(input) {
  if (input.length > 2048) throw new Error("URL maksimal 2.048 karakter.");
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error("URL tidak valid. Sertakan https:// atau http://.");
  }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Gunakan URL HTTP/HTTPS publik tanpa kredensial.");
  }
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")
    || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("Gunakan URL website publik.");
  }
  if (isIP(hostname)) throw new Error("Gunakan domain publik, bukan alamat IP.");
  return url.toString();
}

function help(prefix) {
  return [
    "🧰 *KYZZAPI TOOLS*",
    "",
    `• ${prefix}comparedevice <HP 1> | <HP 2>`,
    `• ${prefix}infonegara <negara>`,
    `• ${prefix}hashgen <teks> [md5|sha1|sha256|sha512]`,
    `• ${prefix}codebeautify <json|html|css|js> <kode>`,
    `• ${prefix}shortlink <url> [layanan]`,
    `• ${prefix}kodepost <kota/wilayah>`,
    `• ${prefix}kyzzquota — cek pemakaian API lokal`,
    "",
    `Contoh: ${prefix}comparedevice Samsung A55 | Redmi Note 13`,
  ].join("\n");
}

async function handler(m, { sock, command = "", text = "", prefix = ".", reply }) {
  const invoked = String(command || m.command || "").toLowerCase();
  const input = String(text || "").trim();
  if (invoked === "kyzztools") return reply(help(prefix));
  if (invoked === "kyzzquota") {
    const usage = getKyzzUsage();
    return reply(
      `📊 *KUOTA KYZZ API (LOKAL)*\n\n` +
      `Hari ini: ${usage.dailyCount}/${KYZZ_DAILY_LIMIT} request\n` +
      `Menit berjalan: ${usage.minuteCount}/${KYZZ_PER_MINUTE_LIMIT} request\n` +
      `Reset: ${usage.nextReset}\n` +
      `API key: ${usage.keyConfigured ? "terkonfigurasi" : "belum diatur"}`,
    );
  }

  if (!input) return reply(help(prefix));

  try {
    if (invoked === "comparedevice") {
      const pair = input.split(/\s*\|\s*|\s+vs\.?\s+/i).map((value) => value.trim()).filter(Boolean);
      if (pair.length !== 2 || pair.some((value) => value.length > 100)) {
        return reply(`Format: ${prefix}comparedevice <HP 1> | <HP 2>\nContoh: ${prefix}comparedevice Samsung A55 | Redmi Note 13`);
      }
      const data = await kyzzGet("tools/compare-device", { hp1: pair[0], hp2: pair[1] });
      return reply(formatResult(data, "PERBANDINGAN HP").slice(0, MAX_REPLY_LENGTH));
    }

    if (invoked === "infonegara") {
      const country = input.slice(0, 100);
      const data = await kyzzGet("tools/info-negara", { country });
      return reply(formatResult(data, "INFO NEGARA").slice(0, MAX_REPLY_LENGTH));
    }

    if (invoked === "kodepost") {
      const city = input.slice(0, 100);
      const data = await kyzzGet("tools/kodepost", { kota: city });
      return reply(formatResult(data, "KODE POS").slice(0, MAX_REPLY_LENGTH));
    }

    if (invoked === "hashgen") {
      const parts = input.split(/\s+/);
      const candidate = parts[parts.length - 1].toLowerCase();
      const algorithm = HASH_ALGORITHMS.has(candidate) ? parts.pop().toLowerCase() : "sha256";
      const value = parts.join(" ").trim();
      if (!value) return reply(`Format: ${prefix}hashgen <teks> [md5|sha1|sha256|sha512]`);
      const data = await kyzzGet("tools/hash", { text: value, algorithm });
      return reply(formatResult(data, `HASH ${algorithm.toUpperCase()}`).slice(0, MAX_REPLY_LENGTH));
    }

    if (invoked === "codebeautify") {
      const firstSpace = input.indexOf(" ");
      const first = (firstSpace < 0 ? input : input.slice(0, firstSpace)).toLowerCase();
      const hasType = CODE_TYPES.has(first);
      const type = hasType ? first : "json";
      const code = hasType
        ? (firstSpace < 0 ? "" : input.slice(firstSpace + 1).trim())
        : input;
      if (!code) return reply(`Format: ${prefix}codebeautify <json|html|css|js> <kode>`);
      if (code.length > MAX_CODE_LENGTH) return reply("❌ Maksimal kode 100.000 karakter.");

      const { data } = await kyzzPost("tools/code-beautify", {
        code,
        type,
        lang: type,
        indent: 2,
        indent_size: 2,
      });
      const formatted = getTextOutput(data);
      if (!formatted) return reply(formatResult(data, "CODE BEAUTIFIER").slice(0, MAX_REPLY_LENGTH));
      if (formatted.length > 3000) {
        return sock.sendMessage(m.chat, {
          document: Buffer.from(formatted, "utf8"),
          mimetype: "text/plain",
          fileName: `formatted.${type === "javascript" ? "js" : type}`,
          caption: `✨ Hasil format kode ${type.toUpperCase()}`,
        }, { quoted: m });
      }
      return reply(`✨ *CODE BEAUTIFIER — ${type.toUpperCase()}*\n\n\`\`\`\n${formatted}\n\`\`\``);
    }

    if (invoked === "shortlink") {
      const [rawUrl, service = "tinyurl"] = input.split(/\s+/);
      const url = parsePublicUrl(rawUrl);
      if (!/^[a-z0-9-]{2,30}$/i.test(service)) return reply("Nama layanan shortlink tidak valid.");
      const data = await kyzzGet("tools/shortlink", { url, service });
      return reply(formatResult(data, "SHORTLINK").slice(0, MAX_REPLY_LENGTH));
    }
  } catch (error) {
    console.error("[kyzz-tools] Request gagal", {
      command: invoked,
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return reply(`❌ ${error?.message || "Fitur KyzzAPI gagal diproses."}`);
  }
}

export { pluginConfig as config, handler };
