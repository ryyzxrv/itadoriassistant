const COMMANDS = [
  "buatinvoice",
  "buatkatalog",
  "buatfaqstore",
  "hitungbep",
  "hitungfee",
  "hitungstok",
  "hitungreseller",
];

const pluginConfig = {
  name: COMMANDS,
  alias: ["bep"],
  category: "store",
  description: "Buat materi toko dan hitung harga, fee, titik impas, serta stok",
  usage: ".buatinvoice | .buatkatalog | .buatfaqstore | .hitungbep | .hitungfee | .hitungstok | .hitungreseller",
  example: ".hitungbep 5000000 50000 30000",
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const formatIdr = (value) => Math.round(value).toLocaleString("id-ID");

function positiveNumber(value) {
  const normalized = String(value || "").replace(/[^\d.,-]/g, "").replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) && number > 0 ? number : null;
}

async function handler(m) {
  const invokedCommand = String(m.command || "").toLowerCase();
  const command = invokedCommand;
  const input = String(m.text || "").trim();

  if (command === "buatinvoice") {
    const [buyer, product, quantityInput, priceInput] = input.split("|").map((part) => part.trim());
    const quantity = quantityInput ? Number(quantityInput) : 1;
    const price = positiveNumber(priceInput);
    if (!buyer || !product || !Number.isInteger(quantity) || quantity <= 0 || !price) {
      return m.reply(
        `Format: \`.buatinvoice nama | produk | jumlah | harga_satuan\`\n` +
          `Contoh: \`.buatinvoice Budi | Panel 4GB | 2 | 15000\``,
      );
    }
    const total = quantity * price;
    if (!Number.isSafeInteger(total)) return m.reply("Total invoice di luar batas angka yang aman.");
    const invoiceId = `INV-${Date.now().toString().slice(-6)}`;
    const date = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    return m.reply(
      `🧾 *INVOICE*\n\n` +
        `No. Invoice: *${invoiceId}*\nTanggal: ${date}\nPembeli: *${buyer}*\n` +
        `Produk: ${product}\nJumlah: ${quantity} × Rp ${formatIdr(price)}\n` +
        `Total: *Rp ${formatIdr(total)}*\nStatus: ⏳ Menunggu pembayaran`,
    );
  }

  if (command === "buatkatalog") {
    const separator = input.indexOf("|");
    const title = separator >= 0 ? input.slice(0, separator).trim() : "";
    const itemsInput = separator >= 0 ? input.slice(separator + 1).trim() : "";
    if (!title || !itemsInput) {
      return m.reply(
        `Format: \`.buatkatalog judul | produk:harga, produk:harga\`\n` +
          `Contoh: \`.buatkatalog Paket | RAM 2GB:5000, RAM 4GB:10000\``,
      );
    }
    const items = itemsInput.split(",").map((item) => item.trim()).filter(Boolean);
    if (!items.length || items.length > 30) return m.reply("Katalog harus berisi 1-30 produk.");
    const formattedItems = items.map((item, index) => {
      const separatorIndex = item.lastIndexOf(":");
      const name = separatorIndex >= 0 ? item.slice(0, separatorIndex).trim() : item;
      const price = separatorIndex >= 0 ? positiveNumber(item.slice(separatorIndex + 1)) : null;
      return `• ${index + 1}. *${name}* — ${price ? `Rp ${formatIdr(price)}` : "Hubungi admin"}`;
    });
    return m.reply(
      `🛍️ *KATALOG ${title.toLocaleUpperCase("id-ID")}*\n\n` +
        formattedItems.join("\n") +
        "\n\n_Minat? Hubungi admin untuk informasi dan pemesanan._",
    );
  }

  if (command === "buatfaqstore") {
    const storeName = input || "Toko Kami";
    return m.reply(
      `❓ *FAQ ${storeName.toLocaleUpperCase("id-ID")}*\n\n` +
        `• *Apakah produk tersedia?*\n  Tanyakan ketersediaan produk sebelum memesan.\n\n` +
        `• *Metode pembayaran apa yang diterima?*\n  [Isi metode pembayaran toko].\n\n` +
        `• *Berapa lama proses pesanan?*\n  [Isi estimasi waktu proses].\n\n` +
        `• *Bagaimana ketentuan garansi atau pengembalian?*\n  [Isi kebijakan toko yang berlaku].`,
    );
  }

  const values = input.split(/\s+/).filter(Boolean);

  if (command === "hitungbep" || command === "bep") {
    const [fixedCost, sellingPrice, variableCost] = values.map(positiveNumber);
    if (!fixedCost || !sellingPrice || !variableCost || sellingPrice <= variableCost) {
      return m.reply(
        `Format: \`.hitungbep biaya_tetap harga_jual biaya_variabel\`\n` +
          `Contoh: \`.hitungbep 5000000 50000 30000\` (harga jual harus di atas biaya variabel).`,
      );
    }
    const units = Math.ceil(fixedCost / (sellingPrice - variableCost));
    return m.reply(
      `📊 *BREAK-EVEN POINT (BEP)*\n\n` +
        `Margin per unit: Rp ${formatIdr(sellingPrice - variableCost)}\n` +
        `BEP unit: *${units.toLocaleString("id-ID")} unit*\n` +
        `Perkiraan omzet BEP: *Rp ${formatIdr(units * sellingPrice)}*`,
    );
  }

  if (command === "hitungfee") {
    const [price, feePercent] = values.map(Number);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(feePercent) || feePercent < 0 || feePercent >= 100) {
      return m.reply(`Format: \`.hitungfee harga fee_persen\`\nContoh: \`.hitungfee 100000 6.5\``);
    }
    const fee = Math.round(price * feePercent / 100);
    const targetPrice = Math.ceil(price / (1 - feePercent / 100));
    return m.reply(
      `💸 *KALKULATOR FEE ${feePercent}%*\n\n` +
        `Harga jual: Rp ${formatIdr(price)}\nPotongan fee: Rp ${formatIdr(fee)}\n` +
        `Perkiraan bersih: *Rp ${formatIdr(price - fee)}*\n` +
        `Harga agar bersih Rp ${formatIdr(price)}: *Rp ${formatIdr(targetPrice)}*`,
    );
  }

  if (command === "hitungstok") {
    const [stock, salesPerDay, leadTimeInput] = values.map(Number);
    const leadTime = leadTimeInput === undefined ? 3 : leadTimeInput;
    if (!Number.isFinite(stock) || stock < 0 || !Number.isFinite(salesPerDay) || salesPerDay <= 0 ||
      !Number.isFinite(leadTime) || leadTime < 0) {
      return m.reply(`Format: \`.hitungstok stok penjualan_per_hari [lead_time_hari]\`\nContoh: \`.hitungstok 120 8 5\``);
    }
    const daysLeft = stock / salesPerDay;
    const reorderPoint = Math.ceil(salesPerDay * leadTime * 1.25);
    return m.reply(
      `📦 *ANALISIS STOK*\n\n` +
        `Stok saat ini: ${stock.toLocaleString("id-ID")} unit\n` +
        `Penjualan per hari: ${salesPerDay.toLocaleString("id-ID")} unit\n` +
        `Estimasi stok habis: *${daysLeft.toFixed(1)} hari*\n` +
        `Titik restock: *${reorderPoint.toLocaleString("id-ID")} unit* ` +
        `(lead time ${leadTime} hari + buffer 25%)`,
    );
  }

  if (command === "hitungreseller") {
    const cost = positiveNumber(input);
    if (!cost) return m.reply(`Format: \`.hitungreseller harga_modal\`\nContoh: \`.hitungreseller 40000\``);
    return m.reply(
      `📦 *SIMULASI HARGA JUAL*\n\n` +
        `Harga modal: Rp ${formatIdr(cost)}\n` +
        `Grosir (+15%): *Rp ${formatIdr(cost * 1.15)}*\n` +
        `Reseller (+25%): *Rp ${formatIdr(cost * 1.25)}*\n` +
        `Dropship (+35%): *Rp ${formatIdr(cost * 1.35)}*\n` +
        `Eceran (+55%): *Rp ${formatIdr(cost * 1.55)}*\n\n` +
        `_Simulasi markup; sesuaikan dengan biaya dan harga pasar._`,
    );
  }

  return m.reply("Perintah toko tidak dikenali.");
}

export { pluginConfig as config, handler };
