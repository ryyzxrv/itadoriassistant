const COMMANDS = ["ibukotadunia", "tabelperiodik", "rumusmtk", "kosakataen", "planetinfo"];

const pluginConfig = {
  name: COMMANDS,
  alias: [],
  category: "tools",
  description: "Referensi ringkas geografi, kimia, matematika, bahasa, dan tata surya",
  usage: ".ibukotadunia | .tabelperiodik | .rumusmtk | .kosakataen | .planetinfo",
  example: ".tabelperiodik",
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const RESPONSES = {
  ibukotadunia:
    "🌍 *IBU KOTA DUNIA*\n" +
    "• Indonesia — Jakarta\n• Jepang — Tokyo\n• Korea Selatan — Seoul\n" +
    "• Inggris — London\n• Prancis — Paris\n• Jerman — Berlin\n" +
    "• Amerika Serikat — Washington, D.C.\n• Turki — Ankara\n" +
    "• Australia — Canberra\n• Kanada — Ottawa\n• Brasil — Brasília\n• Mesir — Kairo",
  tabelperiodik:
    "⚗️ *20 UNSUR PERTAMA TABEL PERIODIK*\n" +
    "1. H — Hidrogen\n2. He — Helium\n3. Li — Litium\n4. Be — Berilium\n" +
    "5. B — Boron\n6. C — Karbon\n7. N — Nitrogen\n8. O — Oksigen\n" +
    "9. F — Fluorin\n10. Ne — Neon\n11. Na — Natrium\n12. Mg — Magnesium\n" +
    "13. Al — Aluminium\n14. Si — Silikon\n15. P — Fosfor\n16. S — Sulfur\n" +
    "17. Cl — Klorin\n18. Ar — Argon\n19. K — Kalium\n20. Ca — Kalsium",
  rumusmtk:
    "📐 *RUMUS MATEMATIKA DASAR*\n" +
    "• Pythagoras: a² + b² = c²\n" +
    "• Akar persamaan kuadrat: x = (-b ± √(b² - 4ac)) / 2a\n" +
    "• Suku ke-n aritmetika: Un = a + (n - 1)b\n" +
    "• Luas lingkaran: L = πr²\n" +
    "• Gradien garis: m = (y₂ - y₁) / (x₂ - x₁)",
  kosakataen:
    "🇬🇧 *KOSAKATA BAHASA INGGRIS*\n" +
    "• Resilient — tangguh\n• Grateful — bersyukur\n• Consistent — konsisten\n" +
    "• Focus — fokus\n• Curious — ingin tahu\n• Improve — meningkatkan\n" +
    "• Reliable — dapat diandalkan\n• Achieve — mencapai",
  planetinfo:
    "🌌 *FAKTA SINGKAT PLANET*\n" +
    "• Terbesar: Jupiter\n• Terkecil: Merkurius\n• Terpanas: Venus\n" +
    "• Planet dengan cincin paling menonjol: Saturnus\n" +
    "• Planet terdekat dari Matahari: Merkurius\n" +
    "• Planet yang dikenal memiliki kehidupan: Bumi",
};

async function handler(m) {
  const response = RESPONSES[String(m.command || "").toLowerCase()];
  if (!response) return m.reply("Materi edukasi tidak tersedia.");
  return m.reply(response);
}

export { pluginConfig as config, handler };
