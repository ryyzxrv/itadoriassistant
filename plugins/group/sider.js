import { getDatabase } from "../../src/lib/data/database.js";
import { initializeSiderActivity } from "../../src/lib/features/sider-activity.js";

const pluginConfig = {
  name: "sider",
  alias: ["antisider"],
  category: "group",
  description: "Beri warning kepada member yang tidak chat selama 15 hari",
  usage: ".sider [on|off|status]",
  example: ".sider on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const db = getDatabase();
  const groupData = db.getGroup(m.chat) || {};
  const setting = groupData.sider || { enabled: false };
  const action = String(m.args?.[0] || "status").toLowerCase();

  if (action === "status") {
    return m.reply(
      `🔎 *ANTI-SIDER*\n\n` +
        `Status: *${setting.enabled ? "aktif" : "nonaktif"}*\n` +
        `Batas tidak aktif: *15 hari*\n` +
        `Pemeriksaan dilakukan saat ada pesan baru di grup.\n` +
        `Admin grup dikecualikan.\n` +
        `Warning dicatat ke sistem grup; batas warning grup tetap berlaku.\n\n` +
        `Gunakan \`${m.prefix}sider on\` atau \`${m.prefix}sider off\`.`,
    );
  }

  if (!["on", "off"].includes(action)) {
    return m.reply(`Gunakan: \`${m.prefix}sider on\`, \`${m.prefix}sider off\`, atau \`${m.prefix}sider status\`.`);
  }

  db.setGroup(m.chat, {
    sider: { ...setting, enabled: action === "on" },
  });

  if (action === "on") {
    try {
      await initializeSiderActivity(m, sock, db);
    } catch (error) {
      console.warn(`[Sider] Gagal memulai pelacakan grup ${m.chat}: ${error.message}`);
    }
  }

  if (!(await db.save())) {
    return m.reply("❌ Pengaturan sider gagal disimpan. Coba lagi sebentar.");
  }
  return m.reply(`✅ Anti-sider ${action === "on" ? "diaktifkan" : "dinonaktifkan"} untuk grup ini.`);
}

export { pluginConfig as config, handler };
