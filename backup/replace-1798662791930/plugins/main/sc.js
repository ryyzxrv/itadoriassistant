import config from "../../config.js";
import { sendCommandCard } from "../../src/lib/core/command-ui.js";
import { getRandomFeatureThumb } from "../../src/lib/core/media.js";
import { runMenuLoading } from "../../src/lib/core/menu-loading.js";

const WEB_URL = "https://Rayvenspace.my.id";

const pluginConfig = {
  name: "sc",
  alias: ["script"],
  category: "main",
  description: "Link script bot Itadori Assistant",
  usage: ".sc",
  example: ".sc",
  isPremium: false,
  isOwner: false,
  isBanned: false,
  isAdmin: false,
  cooldown: 10,
  energi: 0,
  isBotAdmin: false,
  isEnabled: true,
};

async function handler(m, { sock, db }) {
  await runMenuLoading(sock, m.chat, "script Itadori Assistant");
  const botName = config.bot?.name || "Itadori Assistant";
  const groupUrl = config.info?.grupwa || "";
  const channelUrl = config.saluran?.link || "";
  const sections = [
    { title: "FITUR UTAMA", lines: [
      "Multi-device WhatsApp", "Plugin modular dan mudah dikelola",
      "Manajemen grup dan moderasi", "Game, RPG, media, downloader, dan AI",
    ] },
    { title: "TAUTAN", lines: [
      `Website: ${WEB_URL}`,
      ...(groupUrl ? [`Grup WhatsApp: ${groupUrl}`] : []),
      ...(channelUrl ? [`Saluran: ${channelUrl}`] : []),
    ] },
  ];
  return sendCommandCard(sock, m, {
    db,
    title: `${botName} • Script`,
    subtitle: "Informasi source code dan fitur bot",
    body: `Source code ${botName} — bot WhatsApp multi-device dengan sistem plugin modular.`,
    sections,
    imageUrl: getRandomFeatureThumb(),
    emoji: "📦",
  });
}

export { pluginConfig as config, handler };
