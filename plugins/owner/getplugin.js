/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import fs from "fs";
import path from "path";
import config from "../../config.js";
import { AIRich } from "../../src/lib/core/builder.js";

const pluginConfig = {
  name: "getplugin",
  alias: ["cekplugin", "gp", "getplugin-getcode", "plugincode", "sourcecode"],
  category: "owner",
  description: "Dapatkan source code plugin",
  usage: ".getplugin <nama plugin>",
  example: ".getplugin menu",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function searchPlugin(name, pluginsDir) {
  const categories = fs.readdirSync(pluginsDir).filter((f) => {
    return fs.statSync(path.join(pluginsDir, f)).isDirectory();
  });

  for (const category of categories) {
    const categoryPath = path.join(pluginsDir, category);
    const files = fs.readdirSync(categoryPath).filter((f) => f.endsWith(".js"));

    for (const file of files) {
      const baseName = file.replace(".js", "").toLowerCase();
      if (baseName === name.toLowerCase()) {
        return {
          path: path.join(categoryPath, file),
          category,
          file,
        };
      }
    }
  }

  for (const category of categories) {
    const categoryPath = path.join(pluginsDir, category);
    const files = fs.readdirSync(categoryPath).filter((f) => f.endsWith(".js"));

    for (const file of files) {
      const filePath = path.join(categoryPath, file);
      try {
        const content = fs.readFileSync(filePath, "utf-8");
        const aliasMatch = content.match(/alias:\s*\[([^\]]+)\]/);
        if (aliasMatch) {
          const aliases = aliasMatch[1].match(/['"`]([^'"`]+)['"`]/g);
          if (aliases) {
            const cleanAliases = aliases.map((a) =>
              a.replace(/['"`]/g, "").toLowerCase(),
            );
            if (cleanAliases.includes(name.toLowerCase())) {
              return {
                path: filePath,
                category,
                file,
              };
            }
          }
        }
      } catch {}
    }
  }

  return null;
}

function getSimilarPlugins(name, pluginsDir) {
  const results = [];
  const categories = fs.readdirSync(pluginsDir).filter((f) => {
    return fs.statSync(path.join(pluginsDir, f)).isDirectory();
  });

  for (const category of categories) {
    const categoryPath = path.join(pluginsDir, category);
    const files = fs.readdirSync(categoryPath).filter((f) => f.endsWith(".js"));

    for (const file of files) {
      const baseName = file.replace(".js", "").toLowerCase();
      if (
        baseName.includes(name.toLowerCase()) ||
        name.toLowerCase().includes(baseName)
      ) {
        results.push(`${category}/${file}`);
      }
    }
  }

  return results.slice(0, 5);
}

async function handler(m, { sock }) {
  if (!config.isOwner(m.sender)) {
    return m.reply("❌ *Owner Only!*");
  }

  const pluginName = m.args?.[0]?.trim();

  if (!pluginName) {
    return m.reply(
      `📦 *ɢᴇᴛ ᴘʟᴜɢɪɴ*\n\n` +
        `> Dapatkan source code plugin\n\n` +
        `╭┈┈⬡「 📋 *ғᴏʀᴍᴀᴛ* 」\n` +
        `┃ .getplugin <nama>\n` +
        `╰┈┈┈┈┈┈┈┈⬡\n\n` +
        `*Contoh:*\n` +
        `> .getplugin menu\n` +
        `> .getplugin audiosticker\n` +
        `> .getplugin convert/audiosticker`,
    );
  }

  const pluginsDir = path.join(process.cwd(), "plugins");

  let pluginInfo = null;

  if (pluginName.includes("/")) {
    const [category, file] = pluginName.split("/");
    const filePath = path.join(
      pluginsDir,
      category,
      file.endsWith(".js") ? file : `${file}.js`,
    );
    if (fs.existsSync(filePath)) {
      pluginInfo = {
        path: filePath,
        category,
        file: file.endsWith(".js") ? file : `${file}.js`,
      };
    }
  } else {
    pluginInfo = searchPlugin(pluginName, pluginsDir);
  }

  if (!pluginInfo) {
    const similar = getSimilarPlugins(pluginName, pluginsDir);
    let text = `❌ *ᴘʟᴜɢɪɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ*\n\n`;
    text += `> Plugin \`${pluginName}\` tidak ditemukan\n\n`;

    if (similar.length > 0) {
      text += `*Mungkin maksud kamu:*\n`;
      similar.forEach((s) => {
        text += `> - \`${s}\`\n`;
      });
    }

    return m.reply(text);
  }

  const codeBuffer = fs.readFileSync(pluginInfo.path);
  const codeText = codeBuffer.toString("utf-8");

  // Potong per baris, tiap bagian dikirim sebagai blok kode ala Meta AI
  const parts = [""];
  for (const line of codeText.split("\n")) {
    if (parts.at(-1).length + line.length > 20000) parts.push("");
    parts[parts.length - 1] += line + "\n";
  }
  const file = `${pluginInfo.category}/${pluginInfo.file}`;

  try {
    for (const [i, part] of parts.entries()) {
      await new AIRich(sock)
        .addText(`📦 ${file} (${i + 1}/${parts.length}) • ${codeText.split("\n").length} baris`)
        .addCode("javascript", part)
        .send(m.chat);
    }
  } catch {
    await sock.sendMessage(
      m.chat,
      { document: codeBuffer, mimetype: "application/javascript", fileName: pluginInfo.file },
      { quoted: m },
    );
  }
}

export { pluginConfig as config, handler };
