/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import config from "../../config.js";
import { runMenuLoading } from "../../src/lib/core/menu-loading.js";
import { AIRich } from "../../src/lib/core/builder.js";

const SC_THUMB_URL = "https://cdn.zass.in/MN4N0k9J0E.jpeg";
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

async function handler(m, { sock }) {
  await runMenuLoading(sock, m.chat, "script Itadori Assistant");

  const botName = config.bot?.name || "Itadori Assistant";
  const groupUrl = config.info?.grupwa || "";
  const channelUrl = config.saluran?.link || "";
  const rich = new AIRich(sock)
    .setTitle(`⭐ ${botName} • Script`)
    .setContextInfo({
      mentionedJid: m.sender ? [m.sender] : [],
    })
    .addImage(SC_THUMB_URL)
    .addText(
      `🔥 *Source code ${botName}* 🔥\n\n` +
      `Bot WhatsApp multi-device dengan plugin modular, fitur grup, RPG, media, dan AI.\n\n` +
      `🌐 [Website / informasi script](${WEB_URL})`,
    )
    .addTable([
      ["✨ Fitur", "Keterangan"],
      ["Multi-device", "Dukungan beberapa perangkat"],
      ["Plugin modular", "Fitur terpisah dan mudah dikelola"],
      ["Manajemen grup", "Welcome, moderasi, dan tools grup"],
      ["Game & RPG", "Permainan dan sistem RPG"],
      ["Media & AI", "Konversi, downloader, dan asisten AI"],
    ])
    .addText(
      [
        groupUrl && `👥 [Grup WhatsApp](${groupUrl})`,
        channelUrl && `📢 [Saluran](${channelUrl})`,
      ].filter(Boolean).join(" • "),
    );

  return rich.send(m.chat, { quoted: m.raw || m });
}

export { pluginConfig as config, handler };
