/**
 * Scraper TemplateViral (templateviral.web.id)
 * Diadaptasi dari kode scraping publik (puppeteer + cheerio), tanpa proteksi/pengunci apa pun.
 * Catatan jujur: situs ini sekarang hanya bisa diambil lewat scraping HTML (bukan API JSON
 * resmi seperti sebelumnya), jadi beberapa info (ratio, author, jumlah slot foto per template)
 * TIDAK tersedia dari sini. .tvmulti / .tvexport / .tvgas karena itu BELUM bisa direstorasi
 * penuh — lihat getTemplateJob() & exportTemplate() di bawah.
 */
import fs from "fs";
import puppeteer from "puppeteer";

const BASE_URL = "https://templateviral.web.id";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function withBrowser(fn) {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage();
    await page.setUserAgent(UA);
    return await fn(page);
  } finally {
    await browser.close();
  }
}

function toSeconds(mmss) {
  const m = /^(\d+):(\d{2})$/.exec(mmss || "");
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

async function extractCards(targetUrl, limit) {
  return withBrowser(async (page) => {
    await page.goto(targetUrl, { waitUntil: "networkidle2", timeout: 30000 });
    await page.waitForSelector('img[src*="/api/t/"]', { timeout: 10000 }).catch(() => null);
    return page.evaluate((max) => {
      const seen = new Set();
      const out = [];
      const imgs = Array.from(document.querySelectorAll('img[src*="/api/t/"]'));
      for (const img of imgs) {
        const src = img.getAttribute("src") || "";
        const m = src.match(/\/api\/t\/(\d+)\//);
        if (!m) continue;
        const id = m[1];
        if (seen.has(id)) continue;
        seen.add(id);

        const card = img.closest("div[class]")?.parentElement || img.parentElement;
        const lines = card ? card.innerText.split("\n").map((s) => s.trim()).filter(Boolean) : [];
        const title = (img.getAttribute("alt") || lines[0] || `Template ${id}`).trim();
        const duration = lines.find((l) => /^\d+:\d{2}$/.test(l)) || "";

        out.push({
          id,
          title,
          duration,
          cover: `${location.origin}/api/t/${id}/cover.webp`,
          preview: `${location.origin}/api/t/${id}/preview.mp4`,
          page_url: `${location.origin}/?t=${id}`,
        });
        if (out.length >= max) break;
      }
      return out;
    }, limit);
  });
}

function normalizeItems(rawItems, app) {
  return rawItems.map((it) => ({
    id: it.id,
    title: it.title,
    app: app || "-",
    ratio: null, // tidak tersedia dari scraping HTML, situs tidak menampilkannya di listing
    slots: null, // idem — lihat catatan di getTemplateJob()
    duration_s: toSeconds(it.duration),
    author: null,
    cover: it.cover,
    preview: it.preview,
    page_url: it.page_url,
  }));
}

/** Pengganti parseFlags lama: pisahkan posisi argumen vs --flag value. */
export function parseFlags(args) {
  const pos = [];
  const flags = {};
  const list = Array.isArray(args) ? args : [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a?.startsWith("--")) {
      const key = a.slice(2);
      const next = list[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

export async function home({ limit = 10, offset = 0, app } = {}) {
  const targetUrl =
    app === "alight-motion" || app === "am"
      ? `${BASE_URL}/alight-motion`
      : app === "capcut"
        ? `${BASE_URL}/capcut`
        : `${BASE_URL}/`;
  const raw = await extractCards(targetUrl, Math.max(1, Math.min(100, offset + limit)));
  const items = normalizeItems(raw.slice(offset, offset + limit), app);
  return { items, total_available: raw.length, next: offset + items.length < raw.length ? offset + limit : null };
}

export async function search(query, { limit = 10, offset = 0, app } = {}) {
  const q = String(query || "").trim();
  if (!q) throw new Error("Query pencarian wajib diisi");
  const raw = await extractCards(`${BASE_URL}/?q=${encodeURIComponent(q)}`, Math.max(1, Math.min(100, offset + limit)));
  const items = normalizeItems(raw.slice(offset, offset + limit), app);
  return { items, query: q, total_available: raw.length, next: offset + items.length < raw.length ? offset + limit : null };
}

export async function getTemplateJob() {
  // Scraping HTML templateviral.web.id tidak lagi memberi tahu jumlah slot foto
  // per template (dulu ini diambil dari API JSON resmi situs yang sekarang berubah/hilang).
  // Supaya tidak nebak angka, command multi-foto sengaja dihentikan di sini dengan pesan jelas.
  throw new Error(
    "Fitur multi-foto/export belum bisa dipakai: situs sumbernya sudah tidak menyediakan info jumlah slot foto per template lewat scraping biasa.",
  );
}

export async function exportTemplate() {
  throw new Error(
    "Render video (gabung foto ke template) belum didukung di scraper ini — situs sumbernya butuh proses render sendiri yang belum berhasil dipetakan.",
  );
}
