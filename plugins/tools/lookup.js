const pluginConfig = {
  name: "lookup",
  alias: ["dnslookup", "dns"],
  category: "tools",
  description: "Lihat DNS records dan ringkasan WHOIS domain publik",
  usage: ".lookup <domain>",
  example: ".lookup example.com",
  cooldown: 8,
  energi: 1,
  isEnabled: true,
};

function normalizeDomain(input) {
  const domain = String(input || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split(/[/?#]/, 1)[0]
    .replace(/\.$/, "")
    .toLowerCase();
  const label = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";

  if (domain.length > 253 || !new RegExp(`^(?:${label}\\.)+${label}$`).test(domain)) {
    throw new Error("Domain tidak valid. Contoh: example.com");
  }
  return domain;
}

async function fetchLookup(endpoint, domain) {
  const response = await fetch(`https://api.hackertarget.com/${endpoint}/?q=${encodeURIComponent(domain)}`, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { "User-Agent": "ItadoriAssistant/1.0" },
  });
  if (!response.ok) throw new Error(`Layanan lookup merespons HTTP ${response.status}.`);
  const content = await response.text();
  if (Buffer.byteLength(content, "utf8") > 32 * 1024) {
    throw new Error("Layanan lookup mengirimkan hasil terlalu besar.");
  }
  if (/^(error|invalid|api count limit|no records found)/i.test(content.trim())) return "";
  return content.trim();
}

function formatDnsRecords(raw) {
  const records = new Map();
  for (const line of raw.split(/\r?\n/)) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 2) continue;
    const typeIndex = parts.findIndex((part) => ["A", "AAAA", "MX", "NS", "TXT", "CNAME"].includes(part.toUpperCase()));
    if (typeIndex < 0 || !parts[typeIndex + 1]) continue;
    const type = parts[typeIndex].toUpperCase();
    const value = parts.slice(typeIndex + 1).join(" ");
    const values = records.get(type) || [];
    if (values.length < 4 && !values.includes(value)) values.push(value);
    records.set(type, values);
  }

  return ["A", "AAAA", "MX", "NS", "TXT", "CNAME"]
    .filter((type) => records.has(type))
    .map((type) => `• ${type}: ${records.get(type).join(", ")}`)
    .join("\n");
}

function formatWhois(raw) {
  const fields = [
    ["Registrar", /^(?:Registrar|Registrar Name):\s*(.+)$/im],
    ["Dibuat", /^(?:Creation Date|Created On|Registered On):\s*(.+)$/im],
    ["Kedaluwarsa", /^(?:Registry Expiry Date|Expiration Date|Expiry Date):\s*(.+)$/im],
    ["Nameserver", /^(?:Name Server|Nameserver):\s*(.+)$/im],
  ];
  return fields
    .map(([label, pattern]) => {
      const value = raw.match(pattern)?.[1]?.trim();
      return value ? `• ${label}: ${value.slice(0, 120)}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

async function handler(m, { sock, text = "" }) {
  if (!text.trim()) return m.reply(`Masukkan domain.\nContoh: ${m.prefix || "."}lookup example.com`);

  let domain;
  try {
    domain = normalizeDomain(text);
  } catch (error) {
    return m.reply(`❌ ${error.message}`);
  }

  await m.react("🔎");
  const [dnsResult, whoisResult] = await Promise.allSettled([
    fetchLookup("dnslookup", domain),
    fetchLookup("whois", domain),
  ]);
  const dns = dnsResult.status === "fulfilled" ? formatDnsRecords(dnsResult.value) : "";
  const whois = whoisResult.status === "fulfilled" ? formatWhois(whoisResult.value) : "";

  if (!dns && !whois) {
    await m.react("❌");
    const status = [dnsResult, whoisResult]
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason?.message)
      .filter(Boolean);
    console.error("[lookup] Both lookups failed", { domain, errors: status });
    return m.reply("❌ Lookup domain gagal. Layanan mungkin sedang sibuk atau domain tidak memiliki data publik.");
  }

  const sections = [`🔎 *DOMAIN LOOKUP*\n\nDomain: \`${domain}\``];
  if (dns) sections.push(`*DNS Records*\n${dns}`);
  if (whois) sections.push(`*WHOIS*\n${whois}`);
  if (dnsResult.status === "rejected" || whoisResult.status === "rejected") {
    sections.push("_Sebagian data tidak berhasil diambil._");
  }
  await m.react("✅");
  return sock.sendMessage(m.chat, { text: sections.join("\n\n") }, { quoted: m });
}

export { pluginConfig as config, handler };
