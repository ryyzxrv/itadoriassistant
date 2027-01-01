import axios from "axios";

const config = {
  name: "zawa",
  alias: ["xdesign", "zawadesign"],
  category: "tools",
  description: "Jelajahi template desain Zawa X-Design (cutout produk/orang)",
  usage: ".zawa template <product/orang> [kata kunci] [limit]",
  example: ".zawa template product kursi",
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

const API = "https://apiskyzz.vercel.app/api/zawa-xdesign-v1";

async function callZawa(params) {
  const { data } = await axios.get(API, { params, timeout: 20000 });
  if (!data?.status) throw new Error(data?.message || "Scraper gagal mengambil data");
  return data.result;
}

function templateList(result, page) {
  const items = result.template || [];
  if (!items.length) return "❌ Nggak ada template yang ketemu.";
  const lines = items
    .slice(0, 10)
    .map((t, i) => `${i + 1}. *${t.nama}*\n   ID: ${t.id} | kategori: ${t.kategoriId}`)
    .join("\n\n");
  return (
    `🎨 *ZAWA X-DESIGN — TEMPLATE*\n` +
    `» Tipe : ${result.tipe}\n` +
    `» Total : ${result.total}\n\n` +
    `${lines}\n\n` +
    `> Kirim thumbnail template pertama di bawah.`
  );
}

async function handler(m, { sock }) {
  const args = m.args || [];
  const sub = (args[0] || "").toLowerCase();

  if (sub !== "template") {
    return m.reply(
      `🎨 *ZAWA X-DESIGN*\n\n` +
        `\`${m.prefix}zawa template product [kata kunci]\` — template cutout produk\n` +
        `\`${m.prefix}zawa template orang [kata kunci]\` — template cutout orang\n\n` +
        `_Catatan: cuma mode "template" yang sudah dipastikan jalan. Mode lain di scraper ini ` +
        `(katalog 651 tool, kategori+background, harga/kredit, cek kuota) belum saya pasang ` +
        `karena parameternya belum saya verifikasi — kasih tau aksi/param persisnya kalau mau sekalian dibikin._`,
    );
  }

  const tipe = (args[1] || "product").toLowerCase();
  const query = args.slice(2).join(" ");

  await m.react("🕕");
  try {
    const result = await callZawa({ aksi: "template", tipe, limit: 10, ...(query && { q: query }) });
    const thumb = result.template?.[0]?.thumbnail;

    if (thumb) {
      await sock.sendMessage(m.chat, { image: { url: thumb }, caption: templateList(result) }, { quoted: m });
    } else {
      await m.reply(templateList(result));
    }
    await m.react("✅");
  } catch (err) {
    await m.react("❌");
    throw `❌ Gagal ambil template Zawa.\n> _${err.message || "Scraper sedang bermasalah, coba lagi nanti."}_`;
  }
}

export { config, handler };
