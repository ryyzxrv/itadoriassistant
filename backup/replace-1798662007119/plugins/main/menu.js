/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { getThumb, getThumbUrl } from "../../src/lib/core/media.js";
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasidev/elaina-baileys";
import { formatUptime } from "../../src/lib/core/formatter.js";
import {
  getCommandsByCategory,
  getCategories,
} from "../../src/lib/core/plugins.js";

import { menuStyle } from "../../src/lib/core/menu-style.js";

const pluginConfig = {
  name: "menu",
  alias: ["help", "bantuan", "commands", "m"],
  category: "main",
  description: "Menampilkan menu utama bot",
  usage: ".menu",
  example: ".menu",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const CATEGORY_EMOJIS = {
  owner: "👑",
  rpg: "⚔️",
  audio: "🎧",
  maker: "🎨",
  channel: "📢",
  clan: "🏰",
  pushkontak: "📲",
  main: "🏠",
  utility: "🔧",
  tools: "🛠️",
  fun: "🎮",
  game: "🎯",
  download: "📥",
  downloader: "📥",
  search: "🔍",
  sticker: "🖼️",
  media: "🎬",
  ai: "🤖",
  group: "👥",
  religi: "☪️",
  islamic: "🕌",
  info: "ℹ️",
  cek: "🔮",
  menfess: "💌",
  user: "📊",
  canvas: "🎨",
  random: "🎲",
  ephoto: "🖌️",
  jpm: "📨",
  anime: "🍥",
  asupan: "🎞️",
  convert: "🔄",
  berita: "📰",
  nsfw: "🔞",
  linode: "☁️",
  primbon: "🔮",
  cecan: "💃",
  stalker: "🕵️",
  tts: "🗣️",
  vps: "🌊",
};

function getSortedCategories(m, botMode) {
  const categories = getCategories();
  const commandsByCategory = getCommandsByCategory();
  const categoryOrder = [
    "owner",
    "main",
    "utility",
    "tools",
    "maker",
    "convert",
    "fun",
    "game",
    "download",
    "search",
    "sticker",
    "media",
    "ai",
    "group",
    "religi",
    "primbon",
    "info",
    "cek",
    "menfess",
    "economy",
    "user",
    "canvas",
    "random",
    "premium",
    "ephoto",
    "jpm",
    "pushkontak",
    "store",
    "stalker",
  ];
  const modeAllowedMap = {
    md: null,
    store: ["main", "group", "sticker", "owner", "store"],
    pushkontak: ["main", "group", "sticker", "owner", "pushkontak"],
  };
  const modeExcludeMap = {
    md: ["pushkontak", "store"],
    store: null,
    pushkontak: null,
  };
  const allowedCats = modeAllowedMap[botMode];
  const excludeCats = modeExcludeMap[botMode] || [];
  const sortedCats = [...categories].sort((a, b) => {
    const indexA = categoryOrder.indexOf(a);
    const indexB = categoryOrder.indexOf(b);
    return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
  });

  const result = [];
  let totalCmds = 0;
  for (const cat of sortedCats) {
    if (cat === "owner" && !m.isOwner) continue;
    if (allowedCats && !allowedCats.includes(cat.toLowerCase())) continue;
    if (excludeCats && excludeCats.includes(cat.toLowerCase())) continue;
    const cmds = commandsByCategory[cat] || [];
    if (cmds.length === 0) continue;
    const emoji = CATEGORY_EMOJIS[cat] || "📁";
    result.push({ cat, cmds, emoji });
  }
  for (const cat of categories) {
    totalCmds += (commandsByCategory[cat] || []).length;
  }
  return { sorted: result, totalCmds, commandsByCategory };
}

// Hasil upload gambar header dipakai ulang agar menu terkirim cepat
let _headerCache = { key: null, media: null, ts: 0 };
const HEADER_CACHE_TTL = 15 * 60 * 1000;

async function handler(m, { sock, config: botConfig, db, uptime }) {
  const groupData = m.isGroup ? db.getGroup(m.chat) || {} : {};
  const botMode = groupData.botMode || "md";
  const menuVariantRaw = Number(db.setting("menuVariant") || botConfig.ui?.menuVariant || 1);
  const menuVariant = Number.isInteger(menuVariantRaw) && menuVariantRaw >= 1 && menuVariantRaw <= 5 ? menuVariantRaw : 1;

  let imageBuffer = null;
  let thumbBuffer = null;
  try {
    // V4 is intentionally text-only: no image upload or menu audio network transfer.
    if (menuVariant !== 4) {
      imageBuffer = getThumb("menu");
      thumbBuffer = getThumb("quoted");
    }
  } catch (e) {
    console.error("Gagal load assets:", e.message);
  }

  const prefix = botConfig.command?.prefix || ".";
  const saluranId = botConfig.saluran?.id || "120363393471527483@newsletter";
  const saluranName =
    botConfig.saluran?.name || botConfig.bot?.name || "Itadori Assistant";
  const saluranLink =
    botConfig.saluran?.link ||
    "https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O";

  const { sorted: menuSorted, totalCmds } = getSortedCategories(m, botMode);
  const uptimeFormatted = formatUptime(uptime);
  const user = (await db.getUser(m.sender)) || {};

  const now = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" })
  );
  const pad = (n) => String(n).padStart(2, "0");
  const timeStr = `${pad(now.getHours())}.${pad(now.getMinutes())}`;
  const botName = botConfig.bot?.name || "Itadori Assistant";
  const ownerName = botConfig.owner?.name || botConfig.bot?.developer || "Owner";
  const role = m.isOwner ? "Owner" : m.isPremium ? "Premium" : "Member";
  const statusEmoji = m.isOwner ? "👑" : m.isPremium ? "💎" : "🆓";
  const remaining = m.isOwner || m.isPremium ? "∞" : (user.energi ?? 0);

  const bodyText =
    `Itadori Assistant menyediakan berbagai fitur WhatsApp dalam satu tempat. Pilih kategori atau gunakan daftar perintah untuk memulai.`;

  const footerText = [
    "—–·「 PROFILE 」·–—",
    `   ✧ Username : ${m.pushName || "User"}`,
    `   ✧ Status   : ${statusEmoji} ${role}`,
    `   ✧ Limit    : ${remaining}`,
    "",
    "—–·「 SYSTEM 」·–—",
    `   ✧ Bot Name      : ${botName}`,
    `   ✧ Owner         : ${ownerName}`,
    `   ✧ Version       : v${botConfig.bot?.version || "1.0"}`,
    `   ✧ Total Feature : ${totalCmds}`,
    `   ✧ Time          : ${timeStr} WIB`,
    `   ✧ Active since  : ${uptimeFormatted}`,
    "",
    "Terima kasih telah menggunakan Itadori Assistant.",
  ].join("\n");

  const categoryRows = menuSorted.map(({ cat, emoji, cmds }) => ({
    title: `${menuStyle(cat, emoji).emoji} ${menuStyle(cat).label}`,
    description: `${cmds.length} fitur tersedia`,
    id: `${prefix}allmenu ${cat}`,
  }));

  const menuRows = [
    { title: `${menuStyle("allmenu", "📜").emoji} ${menuStyle("allmenu", "", "all menu").label}`, description: `Lihat semua ${totalCmds} fitur bot`, id: `${prefix}allmenu` },
    { title: `${menuStyle("profile", "👤").emoji} ${menuStyle("profile", "", "profile").label}`, description: "Lihat informasi akun kamu", id: `${prefix}profile` },
    { title: `${menuStyle("rules", "📖").emoji} ${menuStyle("rules", "", "rules").label}`, description: "Baca panduan dan aturan bot", id: `${prefix}rules` },
    { title: `${menuStyle("ownerbot", "👑").emoji} ${menuStyle("ownerbot", "", "owner bot").label}`, description: "Hubungi pengembang bot", id: `${prefix}owner` },
    ...categoryRows,
  ];

  const buttons = [
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Menu",
        sections: [
          { title: "MAIN MENU", rows: menuRows.slice(0, 4) },
          { title: "KATEGORI FITUR", rows: categoryRows },
        ],
        icon: "DEFAULT",
      }),
    },
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Support",
        sections: [
          {
            title: `SUPPORT ${botName}`,
            rows: [
              { title: "Contact Owner", description: "Chat langsung dengan pengembang", id: `${prefix}owner` },
              { title: "Donasi", description: "Dukung pengembangan bot", id: `${prefix}donasi` },
            ],
          },
        ],
        icon: "REVIEW",
      }),
    },
  ];

  if (menuVariant === 5) {
    const richMenu = await import("../rich/richmenu.js");
    return richMenu.handler(m, { sock, config: botConfig, db, uptime });
  }

  try {
    let headerMedia = null;
    const sourceImage = imageBuffer || thumbBuffer;
    if (sourceImage && sourceImage.length) {
      const cacheKey = `${sourceImage.length}:${sourceImage.subarray(0, 24).toString("hex")}`;
      if (
        _headerCache.key === cacheKey &&
        Date.now() - _headerCache.ts < HEADER_CACHE_TTL
      ) {
        headerMedia = _headerCache.media;
      } else {
        try {
          headerMedia = await prepareWAMessageMedia(
            { image: sourceImage },
            { upload: sock.waUploadToServer }
          );
          _headerCache = { key: cacheKey, media: headerMedia, ts: Date.now() };
        } catch (mediaError) {
          console.warn("[Menu Native Flow] Gagal menyiapkan gambar:", mediaError.message);
        }
      }
    }

    const ownerNumber = String(
      Array.isArray(botConfig.owner?.number)
        ? botConfig.owner.number[0] || ""
        : botConfig.owner?.number || ""
    ).replace(/\D/g, "");

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        interactiveMessage: {
          header: {
            hasMediaAttachment: !!headerMedia,
            ...(headerMedia ? { imageMessage: headerMedia.imageMessage } : {}),
          },
          body: { text: bodyText },
          footer: { text: footerText },
          nativeFlowMessage: {
            buttons,
            messageParamsJson: JSON.stringify({
              limited_time_offer: {
                text: botConfig.bot?.priceTag || "$9.99 USD",
                url: ownerNumber ? `https://wa.me/${ownerNumber}` : saluranLink,
                copy_code: botName,
              },
            }),
          },
          contextInfo: {
            mentionedJid: [m.sender],
            forwardingScore: 1,
            isForwarded: true,
            ...(saluranId
              ? {
                  forwardedNewsletterMessageInfo: {
                    newsletterJid: saluranId,
                    newsletterName: saluranName,
                    serverMessageId: 127,
                  },
                }
              : {}),
          },
        },
      },
      { quoted: m, userJid: sock.user.jid }
    );

    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

    const menuAudioUrl = menuVariant === 1 ? getThumbUrl("menuAudio") : "";
    if (menuAudioUrl) {
      try {
        await sock.sendMessage(
          m.chat,
          { audio: { url: menuAudioUrl }, mimetype: "audio/mpeg" },
          { quoted: msg },
        );
      } catch (audioError) {
        console.error("[Menu Audio] Gagal mengirim audio:", audioError);
      }
    }
  } catch (error) {
    console.error("[Menu Native Flow] Gagal mengirim menu:", error);
    await m.reply(`${bodyText}\n\n${footerText}`);
  }
}

export default {
  config: pluginConfig,
  handler,
};
