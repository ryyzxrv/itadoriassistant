import QRCode from "qrcode";
import sharp from "sharp";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const MAX_LOGO_PIXELS = 20_000_000;
const QR_SIZE = 768;

const pluginConfig = {
  name: "qrcustom",
  alias: ["qrlogo"],
  category: "tools",
  description: "Buat QR code dengan logo gambar pilihan",
  usage: ".qrcustom <teks/link> (reply gambar untuk logo)",
  example: ".qrcustom https://example.com",
  cooldown: 8,
  energi: 1,
  isEnabled: true,
};

async function getLogoBuffer(message) {
  const target = message.quoted?.isImage ? message.quoted : message.isImage ? message : null;
  if (!target) return null;

  if (Number(target.fileLength) > MAX_LOGO_BYTES) {
    throw new Error("Ukuran gambar logo maksimal 5 MB.");
  }
  const buffer = await target.download();
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Gagal mengunduh gambar logo.");
  if (buffer.length > MAX_LOGO_BYTES) throw new Error("Ukuran gambar logo maksimal 5 MB.");

  const metadata = await sharp(buffer, { limitInputPixels: MAX_LOGO_PIXELS }).metadata();
  if (!metadata.width || !metadata.height || !["jpeg", "png", "webp"].includes(metadata.format)) {
    throw new Error("Logo harus berupa gambar JPEG, PNG, atau WebP.");
  }
  return sharp(buffer, { limitInputPixels: MAX_LOGO_PIXELS })
    .resize(112, 112, { fit: "contain", background: "#ffffff" })
    .png()
    .toBuffer();
}

async function handler(m, { sock, text = "" }) {
  const payload = text.trim();
  if (!payload) {
    return m.reply(`Masukkan teks atau URL untuk QR code.\nContoh: ${m.prefix || "."}qrcustom https://example.com`);
  }
  if (payload.length > 2000) return m.reply("❌ Konten QR maksimal 2.000 karakter.");

  await m.react("⏳");
  try {
    const qr = await QRCode.toBuffer(payload, {
      type: "png",
      width: QR_SIZE,
      margin: 4,
      errorCorrectionLevel: "H",
    });
    const logo = await getLogoBuffer(m);
    const image = logo
      ? await sharp(qr, { limitInputPixels: 2_000_000 })
        .composite([{
          input: {
            create: {
              width: 136,
              height: 136,
              channels: 4,
              background: "#ffffff",
            },
          },
          gravity: "centre",
        }, {
          input: logo,
          gravity: "centre",
        }])
        .png()
        .toBuffer()
      : qr;

    await sock.sendMessage(m.chat, {
      image,
      caption: `📱 *QR Code*\n${payload.slice(0, 120)}${payload.length > 120 ? "…" : ""}`,
    }, { quoted: m });
    await m.react("✅");
  } catch (error) {
    await m.react("❌");
    console.error("[qrcustom] QR generation failed", {
      code: error?.code || null,
      message: error?.message || "Unknown error",
    });
    return m.reply(`❌ Gagal membuat QR code: ${error.message || "periksa teks atau gambar logo."}`);
  }
}

export { pluginConfig as config, handler };
