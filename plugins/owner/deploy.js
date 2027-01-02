import axios from "axios";
import config from "../../config.js";

const MAX_HTML_BYTES = 1_000_000;
const pluginConfig = {
  name: "deploy",
  alias: ["deploy-vercel"],
  category: "owner",
  description: "Deploy HTML statis ke Vercel",
  usage: ".deploy <nama-website> (reply HTML atau file .html)",
  example: ".deploy halaman-saya",
  isOwner: true,
  cooldown: 60,
  energi: 0,
  isEnabled: true,
};

function getQuotedDocumentInfo(quoted) {
  const document = quoted?.message?.documentMessage
    || quoted?.message?.documentWithCaptionMessage?.message?.documentMessage;
  return {
    mime: quoted?.mimetype || quoted?.msg?.mimetype || document?.mimetype || "",
    filename: quoted?.fileName || quoted?.filename || quoted?.msg?.fileName || document?.fileName || "",
  };
}

async function getHtmlContent(quoted) {
  if (!quoted) throw new Error("Reply pesan berisi HTML atau file .html terlebih dahulu.");

  const inlineText = quoted.text || quoted.body || quoted.caption || quoted.msg?.text || quoted.msg?.caption;
  const { mime, filename } = getQuotedDocumentInfo(quoted);
  let html;

  if (typeof inlineText === "string" && inlineText.trim()) {
    html = inlineText;
  } else if (mime === "text/html" || /\.html?$/i.test(filename)) {
    if (typeof quoted.download !== "function") throw new Error("File HTML tidak dapat diunduh.");
    const buffer = await quoted.download();
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Gagal mengunduh file HTML.");
    if (buffer.length > MAX_HTML_BYTES) throw new Error("Ukuran file HTML maksimal 1 MB.");
    html = buffer.toString("utf8");
  } else {
    throw new Error("Format tidak didukung. Reply teks HTML atau dokumen .html.");
  }

  if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
    throw new Error("Ukuran HTML maksimal 1 MB.");
  }
  if (!/<(?:!doctype\s+html|html|head|body)\b/i.test(html)) {
    throw new Error("Konten tidak terlihat seperti dokumen HTML.");
  }
  return html;
}

function normalizeProjectName(input) {
  const name = String(input || "").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) {
    throw new Error("Nama project hanya boleh berisi huruf kecil, angka, dan tanda hubung (maksimal 63 karakter).");
  }
  return name;
}

function getVercelErrorMessage(error, token) {
  const message = error?.response?.data?.error?.message
    || error?.response?.data?.message
    || error?.message
    || "Unknown error";
  return String(message).split(token).join("[TOKEN]");
}

async function handler(m, { sock, args = [], text = "" }) {
  const requestedName = args[0] || String(text).trim().split(/\s+/)[0];
  if (!requestedName) {
    return m.reply(
      `🚀 *DEPLOY HTML KE VERCEL*\n\n` +
      `Reply teks HTML atau file .html, lalu jalankan:\n` +
      `\`${m.prefix || "."}deploy <nama-website>\`\n\n` +
      `Contoh: \`${m.prefix || "."}deploy halaman-saya\``,
    );
  }

  let name;
  try {
    name = normalizeProjectName(requestedName);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }

  const token = config.vercel?.token?.trim();
  if (!token) return m.reply("❌ Vercel token belum diatur pada config.vercel.token di config.js.");

  let html;
  try {
    html = await getHtmlContent(m.quoted);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }

  await m.react("🚀");
  try {
    const { data } = await axios.post(
      "https://api.vercel.com/v13/deployments",
      {
        name,
        project: name,
        target: "production",
        files: [{ file: "index.html", data: html }],
        projectSettings: { framework: null },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 60000,
        maxBodyLength: MAX_HTML_BYTES + 1024 * 1024,
      },
    );

    const deploymentUrl = String(data?.url || "").trim();
    if (!deploymentUrl || !/^[a-z0-9.-]+$/i.test(deploymentUrl)) {
      throw new Error("Vercel tidak mengembalikan URL deployment yang valid.");
    }

    await sock.sendMessage(m.chat, {
      text:
        `╭──「 *DEPLOY BERHASIL* 」\n` +
        `│\n` +
        `│ 🌐 Nama: ${name}\n` +
        `│ ☁️ Platform: Vercel\n` +
        `│ ⚙️ Status: ${data?.readyState || "Building"}\n` +
        `│ 🔗 https://${deploymentUrl}\n` +
        `│\n` +
        `╰────────────────`,
    }, { quoted: m });
    await m.react("✅");
  } catch (error) {
    await m.react("❌");
    const message = getVercelErrorMessage(error, token);
    console.error("[deploy] Vercel deployment failed", {
      status: error?.response?.status || null,
      code: error?.code || null,
      message,
    });
    return m.reply(`❌ *DEPLOY GAGAL*\n\n> ${message}`);
  }
}

export { pluginConfig as config, handler };
