import { kyzzGet } from "../../src/lib/core/kyzz-api.js";
import apiSettings from "../../src/settings/apikey.js";

const MAX_RESULTS = 10;
const MAX_CHAPTERS = 20;
const PAGES_PER_BATCH = 10;

const pluginConfig = {
  name: "komik",
  alias: ["manga", "manhwa"],
  category: "search",
  description: "Cari, lihat detail, dan baca komik dari Keikomik",
  usage: ".komik <judul|populer|list|genre|detail|baca>",
  example: ".komik Jujutsu Kaisen",
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

async function requestApi(endpoint, params = {}) {
  return kyzzGet(`manga/keikomik/${endpoint}`, params);
}

function unwrap(data) {
  let value = data;
  for (let depth = 0; depth < 4; depth += 1) {
    if (!value || typeof value !== "object" || Array.isArray(value)) break;
    const key = ["data", "result", "results", "items", "manga", "komik"]
      .find((candidate) => value[candidate] !== undefined);
    if (!key) break;
    value = value[key];
  }
  return value;
}

function getArray(data, keys = ["items", "results", "manga", "komik", "genres", "chapters", "pages", "images"]) {
  const value = unwrap(data);
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(value[key])) return value[key];
  }
  return [];
}

function firstValue(object, keys) {
  for (const key of keys) {
    const value = object?.[key];
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      if (text) return text;
    }
  }
  return "";
}

function getSlug(value) {
  if (!value) return "";
  const raw = String(value).trim();
  try {
    if (/^https?:\/\//i.test(raw)) {
      const segments = new URL(raw).pathname.split("/").filter(Boolean);
      return segments[segments.length - 1] || "";
    }
  } catch {
    return raw.replace(/^\/+|\/+$/g, "");
  }
  return raw.replace(/^\/+|\/+$/g, "");
}

function getTitle(item) {
  if (typeof item === "string") return item;
  return firstValue(item, [
    "title",
    "name",
    "judul",
    "comicTitle",
    "mangaTitle",
    "chapterTitle",
    "chapter_title",
    "chapterNumber",
    "chapter_number",
  ]) || "Tanpa judul";
}

function getItems(data) {
  return getArray(data, ["items", "results", "manga", "komik", "list"]);
}

function formatComicList(title, items, prefix) {
  if (!items.length) return `Tidak ada hasil untuk *${title}*.`;

  const shown = items.slice(0, MAX_RESULTS);
  let message = `📚 *${title}*\n\n`;
  shown.forEach((item, index) => {
    const name = getTitle(item);
    const slug = getSlug(firstValue(item, ["slug", "url", "id", "href"]));
    const type = firstValue(item, ["type", "jenis"]);
    const latest = firstValue(item, ["latestChapter", "latest_chapter", "lastChapter", "chapter"]);
    message += `*${index + 1}. ${name}*\n`;
    if (type) message += `   📖 ${type}\n`;
    if (latest) message += `   🆕 Chapter: ${latest}\n`;
    if (slug) message += `   🔎 Detail: \`${prefix}komik detail ${slug}\`\n`;
    message += "\n";
  });

  if (items.length > shown.length) {
    message += `Menampilkan ${shown.length} dari ${items.length} hasil.`;
  }
  return message.trim();
}

function getChapterList(detail) {
  return getArray(detail, ["chapters", "chapterList", "chapter_list", "chapter"]);
}

function getPageUrl(page) {
  if (typeof page === "string") return page;
  return firstValue(page, ["url", "image", "imageUrl", "image_url", "src", "link", "original", "full"]);
}

function getPages(data) {
  return getArray(data, ["pages", "images", "image", "chapterImages", "chapter_images"])
    .map(getPageUrl)
    .filter((url) => /^https?:\/\//i.test(url));
}

function getSafeError(error) {
  const message = error?.response?.data?.message;
  let safeMessage;
  if (typeof message === "string" && message.trim()) {
    safeMessage = message.trim();
  } else if (error?.response?.status) {
    safeMessage = `API merespons dengan status ${error.response.status}.`;
  } else if (error?.code) {
    safeMessage = `Koneksi ke API gagal (${error.code}).`;
  } else {
    safeMessage = error?.message || "Terjadi kesalahan saat menghubungi API.";
  }

  const key = apiSettings.APIkey?.kyzz?.trim();
  return key ? safeMessage.split(key).join("[API_KEY]") : safeMessage;
}

function helpText(prefix) {
  return (
    `📚 *KOMIK KEIKOMIK*\n\n` +
    `• ${prefix}komik <judul> — cari komik\n` +
    `• ${prefix}komik populer — komik populer\n` +
    `• ${prefix}komik list [manga|manhwa|manhua] [halaman]\n` +
    `• ${prefix}komik genre — daftar genre\n` +
    `• ${prefix}komik detail <slug> — detail dan chapter\n` +
    `• ${prefix}komik baca <slug-komik> <slug-chapter> [halaman-awal]\n\n` +
    `Contoh: ${prefix}komik Jujutsu Kaisen`
  );
}

async function handler(m, { text, sock, usedPrefix }) {
  const input = (text || "").trim();
  const prefix = usedPrefix || m.prefix || ".";

  if (!input) return m.reply(helpText(prefix));

  const [actionOrQuery, ...rest] = input.split(/\s+/);
  const action = actionOrQuery.toLowerCase();

  await m.react("⏳");
  try {
    if (action === "populer" || action === "popular") {
      const data = await requestApi("popular");
      await m.react("✅");
      return m.reply(formatComicList("KOMIK POPULER", getItems(data), prefix));
    }

    if (action === "list") {
      const types = new Set(["manga", "manhwa", "manhua"]);
      const type = types.has((rest[0] || "").toLowerCase()) ? rest.shift() : "Manga";
      const page = Math.max(1, Number.parseInt(rest[0], 10) || 1);
      const data = await requestApi("list", { page, type });
      await m.react("✅");
      return m.reply(formatComicList(`KATALOG ${type.toUpperCase()} • HALAMAN ${page}`, getItems(data), prefix));
    }

    if (action === "genre" || action === "genres") {
      const data = await requestApi("genres");
      const genres = getArray(data, ["genres", "items", "results", "list"]);
      const names = genres
        .map((genre) => typeof genre === "string" ? genre : firstValue(genre, ["name", "title", "genre", "slug"]))
        .filter(Boolean);
      await m.react("✅");
      return m.reply(names.length
        ? `🏷️ *GENRE KOMIK*\n\n${names.map((name, index) => `${index + 1}. ${name}`).join("\n")}`
        : "Daftar genre kosong atau format respons API tidak dikenali.");
    }

    if (action === "detail") {
      const slug = getSlug(rest[0]);
      if (!slug) {
        await m.react("❌");
        return m.reply(`Gunakan: ${prefix}komik detail <slug>\nContoh: ${prefix}komik detail jujutsu-kaisen`);
      }

      const data = await requestApi("detail", { slug });
      const detail = unwrap(data);
      const title = getTitle(detail);
      const synopsis = firstValue(detail, ["description", "synopsis", "sinopsis"]);
      const type = firstValue(detail, ["type", "jenis"]);
      const status = firstValue(detail, ["status"]);
      const chapters = getChapterList(detail);
      let message = `📖 *${title}*\n`;
      if (type) message += `\n📚 Tipe: ${type}`;
      if (status) message += `\n📌 Status: ${status}`;
      if (synopsis) message += `\n\n_${synopsis.slice(0, 900)}${synopsis.length > 900 ? "..." : ""}_`;
      if (chapters.length) {
        message += `\n\n📑 *Chapter tersedia (${chapters.length}):*\n`;
        chapters.slice(0, MAX_CHAPTERS).forEach((chapter) => {
          const chapterName = getTitle(chapter);
          const chapterSlug = getSlug(firstValue(chapter, ["slug", "chapter", "url", "id", "href"]));
          message += `• ${chapterName}${chapterSlug ? ` — \`${prefix}komik baca ${slug} ${chapterSlug}\`` : ""}\n`;
        });
        if (chapters.length > MAX_CHAPTERS) {
          message += `...dan ${chapters.length - MAX_CHAPTERS} chapter lainnya.\n`;
        }
      }
      await m.react("✅");
      return m.reply(message.slice(0, 3800));
    }

    if (action === "baca" || action === "read") {
      const slug = getSlug(rest[0]);
      const chapter = getSlug(rest[1]);
      const startPage = Math.max(1, Number.parseInt(rest[2], 10) || 1);
      if (!slug || !chapter) {
        await m.react("❌");
        return m.reply(`Gunakan: ${prefix}komik baca <slug-komik> <slug-chapter> [halaman-awal]`);
      }

      const data = await requestApi("read", { slug, chapter });
      const pages = getPages(data);
      if (!pages.length) {
        await m.react("❌");
        return m.reply("❌ Daftar gambar chapter kosong atau format respons API tidak dikenali.");
      }

      if (startPage > pages.length) {
        await m.react("❌");
        return m.reply(`Chapter ini memiliki ${pages.length} halaman.`);
      }

      const batch = pages.slice(startPage - 1, startPage - 1 + PAGES_PER_BATCH);
      await m.react("✅");
      for (let index = 0; index < batch.length; index += 1) {
        await sock.sendMessage(
          m.chat,
          {
            image: { url: batch[index] },
            caption: `📖 Halaman ${startPage + index} / ${pages.length}`,
          },
          { quoted: m.raw || m },
        );
      }

      const nextPage = startPage + batch.length;
      if (nextPage <= pages.length) {
        await m.reply(`Ada ${pages.length - nextPage + 1} halaman tersisa. Lanjutkan dengan:\n${prefix}komik baca ${slug} ${chapter} ${nextPage}`);
      }
      return;
    }

    const query = actionOrQuery === "search" ? rest.join(" ").trim() : input;
    if (!query) {
      await m.react("❌");
      return m.reply(`Masukkan judul yang ingin dicari.\nContoh: ${prefix}komik Jujutsu Kaisen`);
    }
    const data = await requestApi("search", { query });
    await m.react("✅");
    return m.reply(formatComicList(`HASIL PENCARIAN: ${query.toUpperCase()}`, getItems(data), prefix));
  } catch (error) {
    await m.react("❌");
    const message = getSafeError(error);
    console.error("[Komik] API request failed", {
      code: error?.code || null,
      status: error?.response?.status || null,
    });
    return m.reply(`❌ Gagal memproses permintaan komik: ${message}`);
  }
}

export { pluginConfig as config, handler };
