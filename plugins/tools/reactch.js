const API_BASE_URL = "https://api.aldoxd.com";
const DEFAULT_API_KEY =
  process.env.ALDOXD_API_KEY || globalThis.config?.aldoxdApiKey || "aldo_f4042d29b7cbfc1ec1047c8e8ec7c064dad2";

const CHANNEL_POST_REGEX =
  /^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]+\/\d+(?:[/?#].*)?$/i;

const pluginConfig = {
  name: "reactch",
  alias: ["reactch-rch"],
  category: "tools",
  description: "Kirim reaksi emoji ke postingan WhatsApp Channel via API",
  usage: ".reactch <url_postingan> <emoji>",
  example: ".reactch https://whatsapp.com/channel/0029Vb9noMi1dAwBYFjvAx26/513 😜",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

async function replyToCommand(m, sock, text) {
  return sock.sendMessage(m.chat, { text }, { quoted: m });
}

function parseChannelArgs(args = []) {
  const url = (args[0] || "").trim();
  const reaction = args.slice(1).join(" ").trim();
  return { url, reaction };
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const { url, reaction } = parseChannelArgs(m.args);

  if (!url || !reaction) {
    return replyToCommand(
      m,
      sock,
      `Format salah.\nContoh: ${prefix}reactch https://whatsapp.com/channel/0029Vb9noMi1dAwBYFjvAx26/513 😜`,
    );
  }

  if (!CHANNEL_POST_REGEX.test(url)) {
    return replyToCommand(
      m,
      sock,
      "URL harus berupa link postingan WhatsApp Channel yang valid (contoh: `https://whatsapp.com/channel/<id>/513`).",
    );
  }

  const apiKey = DEFAULT_API_KEY;
  if (!apiKey) {
    return replyToCommand(
      m,
      sock,
      "API key belum diatur. Set `ALDOXD_API_KEY` di environment atau `globalThis.config.aldoxdApiKey`.",
    );
  }

  const endpoint = new URL("/api/tools/rch", API_BASE_URL);
  endpoint.searchParams.set("apikey", apiKey);
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("reaction", reaction);

  const controller = new AbortController();
  // Endpoint ini bisa memakan waktu beberapa detik sebelum antrean merespons
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(endpoint.toString(), {
      method: "GET",
      signal: controller.signal,
    });

    const rawText = await response.text();
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }

    if (!response.ok || !data?.status) {
      const detail = data?.message || rawText.slice(0, 300) || "Respons tidak valid";
      return replyToCommand(
        m,
        sock,
        `Gagal mengirim reaksi (HTTP ${response.status}).\n${detail}`,
      );
    }

    const res = data.result || {};
    const workers = res.workers || {};

    return replyToCommand(
      m,
      sock,
      `✅ *React Channel Masuk Antrean*\n\n` +
        `• Versi: ${res.version || "v1"}\n` +
        `• Status: ${res.status || "Queued"}\n` +
        `• Emoji: ${res.reaction || reaction}\n` +
        `• Workers: total ${workers.total ?? "-"} (queued: ${workers.queued ?? "-"}, ok: ${workers.success ?? "-"}, fail: ${workers.failed ?? "-"})\n` +
        `• Info: ${res.message || "-"}`,
    );
  } catch (error) {
    const reason =
      error?.name === "AbortError" ? "Request timeout (20s)." : error.message;
    return replyToCommand(m, sock, `Error saat memanggil API: ${reason}`);
  } finally {
    clearTimeout(timeoutId);
  }
}

export { pluginConfig as config, handler };