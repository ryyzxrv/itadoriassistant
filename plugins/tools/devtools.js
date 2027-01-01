import { randomUUID } from "node:crypto";

const COMMANDS = ["jsoncheck", "jsonfmt", "jsonmin", "uuidgen", "wordcount"];

const pluginConfig = {
  name: COMMANDS,
  alias: [],
  category: "tools",
  description: "Validasi dan format JSON, buat UUID, dan hitung teks",
  usage: ".jsoncheck|jsonfmt|jsonmin <JSON> · .uuidgen [1-10] · .wordcount <teks>",
  example: ".jsonfmt {\"nama\":\"Itadori\"}",
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const command = String(m.command || "").toLowerCase();
  const rawText = String(m.text || "");
  const input = rawText.trim();

  if (command === "uuidgen") {
    const count = input ? Number(input) : 1;
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return m.reply("Jumlah UUID harus berupa angka 1-10. Contoh: `.uuidgen 3`");
    }
    return m.reply(Array.from({ length: count }, () => randomUUID()).join("\n"));
  }

  if (command === "wordcount") {
    if (!input) return m.reply("Masukkan teks yang ingin dihitung.");
    const words = input.match(/\S+/gu) || [];
    const characters = [...rawText].length;
    return m.reply(
      `📊 *ANALISIS TEKS*\n` +
        `• Kata: *${words.length.toLocaleString("id-ID")}*\n` +
        `• Karakter: *${characters.toLocaleString("id-ID")}*\n` +
        `• Baris: *${rawText.split(/\r\n|\r|\n/).length.toLocaleString("id-ID")}*`,
    );
  }

  if (!input) {
    return m.reply(`Kirim JSON yang ingin diproses.\nContoh: \`.${command} {"ok":true}\``);
  }

  let parsed;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    return m.reply(`❌ JSON tidak valid: ${error.message}`);
  }

  if (command === "jsoncheck") {
    const type = Array.isArray(parsed) ? "Array" : parsed === null ? "Null" : typeof parsed;
    return m.reply(`✅ JSON valid. Tipe data: *${type}*`);
  }

  const output = command === "jsonfmt" ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed);
  if (output.length > 12000) {
    return m.reply("Hasil terlalu panjang untuk dikirim di chat (maksimum 12.000 karakter).");
  }
  return m.reply(`\`\`\`json\n${output}\n\`\`\``);
}

export { pluginConfig as config, handler };
