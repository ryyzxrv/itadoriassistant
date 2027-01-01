import config from "../../../config.js";
import { buildRichHtmlPayload, escapeHtml } from "../features/rich-engine.js";
import { getRandomFeatureThumb } from "./media.js";
import { getDatabase } from "../data/database.js";

function getVariant(db) {
  const raw = Number(db?.setting?.("menuVariant") ?? config.ui?.menuVariant ?? 1);
  return Number.isInteger(raw) && raw >= 1 && raw <= 5 ? raw : 1;
}

function buildHtml({ title, subtitle = "", body = "", sections = [], accent = "#38bdf8" }) {
  const safeTitle = escapeHtml(String(title || config.bot?.name || "Itadori Assistant"));
  const safeSubtitle = escapeHtml(String(subtitle || ""));
  const safeBody = escapeHtml(String(body || "")).replace(/\n/g, "<br>");
  const rows = sections.map((section) => {
    const heading = escapeHtml(String(section.title || ""));
    const lines = (Array.isArray(section.lines) ? section.lines : [section.value || ""])
      .filter(Boolean).map((line) => `<div class="line">${escapeHtml(String(line))}</div>`).join("");
    return `<section><h3>${heading}</h3>${lines}</section>`;
  }).join("");
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}body{margin:0;padding:18px;background:#080d18;color:#e8eef8;font-family:Arial,sans-serif}.card{max-width:620px;margin:auto;border:1px solid #26364b;border-radius:18px;overflow:hidden;background:linear-gradient(145deg,#111d30,#0b1220);box-shadow:0 12px 34px #0008}.top{padding:20px 22px;border-bottom:1px solid #243449;background:linear-gradient(110deg,${accent}20,transparent)}.eyebrow{font-size:10px;letter-spacing:2px;color:${accent};font-weight:700}.title{font-size:23px;font-weight:800;margin:8px 0 4px}.sub{font-size:12px;color:#94a9c2}.body{padding:18px 22px;color:#d5e0ed;font-size:13px;line-height:1.65}section{margin:0 0 14px;padding:13px 14px;border:1px solid #26364b;border-radius:12px;background:#101a2a}h3{margin:0 0 8px;font-size:12px;color:${accent};letter-spacing:.5px}.line{font-size:12px;line-height:1.7;color:#d8e3f0;overflow-wrap:anywhere}.foot{padding:12px 22px;border-top:1px solid #243449;color:#71849c;font-size:10px}</style></head><body><main class="card"><header class="top"><div class="eyebrow">ITADORI ASSISTANT</div><div class="title">${safeTitle}</div><div class="sub">${safeSubtitle}</div></header><div class="body">${safeBody}${rows}</div><footer class="foot">Yuji system • ${escapeHtml(String(config.bot?.name || "Itadori Assistant"))}</footer></main></body></html>`;
}

/** Global presentation layer for command cards. Variant follows .setmenu. */
export async function sendCommandCard(sock, m, options = {}) {
  const db = options.db || getDatabase();
  const variant = getVariant(db);
  const title = options.title || "Itadori Assistant";
  const subtitle = options.subtitle || "";
  const body = options.body || "";
  const sections = Array.isArray(options.sections) ? options.sections : [];
  const text = [
    `✦ *${title}*`, subtitle,
    body,
    ...sections.flatMap((section) => [section.title ? `\n*${section.title}*` : "", ...(section.lines || [section.value || ""]).filter(Boolean).map((line) => `› ${line}`)]),
  ].filter(Boolean).join("\n");

  if (variant === 4) {
    await sock.sendMessage(m.chat, { text }, { quoted: m.raw || m });
    return true;
  }

  if (variant === 3 || variant === 5) {
    const html = buildHtml({ ...options, title, subtitle, body, sections });
    try {
      await sock.relayMessage(m.chat, buildRichHtmlPayload(html, title, { quoted: m.raw || m }), {});
      try { await sock.sendMessage(m.chat, { react: { text: options.emoji || "✨", key: m.key } }); } catch {}
      return true;
    } catch {
      // Older WhatsApp clients may reject rich cards; continue with the regular fallback.
    }
  }

  const imageUrl = options.imageUrl || getRandomFeatureThumb();
  if (imageUrl) {
    try {
      await sock.sendMessage(m.chat, { image: { url: imageUrl }, caption: text }, { quoted: m.raw || m });
      return true;
    } catch {}
  }
  await sock.sendMessage(m.chat, { text }, { quoted: m.raw || m });
  return true;
}

export function getCommandUiVariant(db) {
  return getVariant(db || getDatabase());
}
