const MAX_PASTE_BYTES = 512 * 1024;
const pluginConfig = {
  name: "getpaste",
  alias: ["getpb"],
  category: "tools",
  description: "Ambil teks dari paste publik Pastebin",
  usage: ".getpaste <link Pastebin>",
  example: ".getpaste https://pastebin.com/Gu8RZaqv",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

function getRawPasteUrl(input) {
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Masukkan tautan Pastebin yang valid.");
  }

  const hostname = url.hostname.toLowerCase();
  const match = url.pathname.match(/^\/([a-z0-9]{4,32})\/?$/i);
  if (!["pastebin.com", "www.pastebin.com"].includes(hostname) || !match) {
    throw new Error("Gunakan tautan paste publik, contoh: https://pastebin.com/Gu8RZaqv");
  }
  return `https://pastebin.com/raw/${match[1]}`;
}

async function readLimitedText(response) {
  const declaredLength = Number(response.headers.get("content-length")) || 0;
  if (declaredLength > MAX_PASTE_BYTES) throw new Error("Isi paste melebihi batas 512 KB.");
  if (!response.body) throw new Error("Pastebin tidak mengirimkan isi paste.");

  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_PASTE_BYTES) {
        await reader.cancel();
        throw new Error("Isi paste melebihi batas 512 KB.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks).toString("utf8").trim();
}

async function handler(m, { sock, text = "" }) {
  if (!text.trim()) {
    return m.reply(`Masukkan tautan Pastebin.\nContoh: ${m.prefix || "."}getpaste https://pastebin.com/Gu8RZaqv`);
  }

  let rawUrl;
  try {
    rawUrl = getRawPasteUrl(text);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }

  await m.react("📋");
  try {
    const response = await fetch(rawUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "ItadoriAssistant/1.0" },
    });
    if (!response.ok) throw new Error(`Pastebin merespons HTTP ${response.status}.`);

    const content = await readLimitedText(response);
    if (!content) throw new Error("Paste kosong atau tidak dapat diakses.");

    if (Buffer.byteLength(content, "utf8") > 3000) {
      await sock.sendMessage(m.chat, {
        document: Buffer.from(content, "utf8"),
        mimetype: "text/plain",
        fileName: "pastebin.txt",
        caption: `📋 Pastebin (${content.split("\n").length} baris)`,
      }, { quoted: m });
    } else {
      await m.reply(`📋 *ISI PASTEBIN*\n\n\`\`\`\n${content}\n\`\`\``);
    }
    await m.react("✅");
  } catch (error) {
    await m.react("❌");
    console.error("[getpaste] Gagal mengambil paste", {
      code: error?.cause?.code || error?.code || null,
      message: error?.message || "Unknown error",
    });
    return m.reply(`❌ Gagal mengambil paste: ${error.message || "coba lagi nanti."}`);
  }
}

export { pluginConfig as config, handler };
