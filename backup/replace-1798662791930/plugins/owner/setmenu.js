/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ version: v6 free
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { fetchThumb } from "../../src/lib/core/media.js";
import config from "../../config.js";

const pluginConfig = {
  name: "setmenu",
  alias: ["menuvariant", "menutype", "menustyle"],
  category: "owner",
  description: "Mengatur variant tampilan menu utama bot (1-5, termasuk RichMenu)",
  usage: ".setmenu <1-5 | v1-v5>",
  example: ".setmenu 5",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const VARIANTS = {
  1: {
    id: 1,
    name: "NATIVE FLOW",
    desc: "Banner gambar untuk menu dan kartu command",
    emoji: "✨",
  },
  2: {
    id: 2,
    name: "LOCATION MENU",
    desc: "Kartu bergaya ringkas dengan banner command",
    emoji: "📍",
  },
  3: {
    id: 3,
    name: "IMAGE CAPTION",
    desc: "Kartu HTML modern untuk command yang mendukung",
    emoji: "🖼️",
  },
  4: {
    id: 4,
    name: "MINIMALIST TEXT",
    desc: "Teks minimal tanpa banner atau kartu HTML",
    emoji: "📝",
  },
  5: {
    id: 5,
    name: "RICHMENU (HTML)",
    desc: "Rich HTML untuk menu dan command yang mendukung",
    emoji: "🕹️",
  },
};

function parseMenuVariant(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return null;
  if (["rich", "richmenu", "html"].includes(s)) return 5;
  const m = s.match(/^v?([1-5])$/);
  return m ? parseInt(m[1], 10) : null;
}

async function handler(m, { sock, db }) {
  const rawArg = (m.args?.[0] || m.text || "").trim();

  if (rawArg) {
    const id = parseMenuVariant(rawArg);
    const selected = id ? VARIANTS[id] : null;
    if (!selected) {
      return m.reply(
        `❌ *Variant menu tidak valid*\n\n` +
          `Pilihan tersedia:\n` +
          Object.values(VARIANTS)
            .map((v) => `  • *v${v.id}* (${v.id}) — ${v.name}`)
            .join("\n")
      );
    }

    db.setting("menuVariant", selected.id);
    db.setting("commandUiVariant", selected.id);
    const saved = await db.save();
    if (!saved) return m.reply("❌ Pengaturan gagal disimpan ke database. Coba lagi.");

    return m.reply(
      `✅ *TAMPILAN GLOBAL DIUBAH*\n\n` +
        `${selected.emoji} *V${selected.id} — ${selected.name}*\n` +
        `_${selected.desc}_`
    );
  }

  let current = db.setting("menuVariant") || db.setting("commandUiVariant") || config.ui?.menuVariant || 1;
  if (!VARIANTS[current]) current = 1;

  const rows = Object.values(VARIANTS).map((val) => {
    const mark = val.id === current ? " ✓" : "";
    return {
      title: `${val.emoji} V${val.id}${mark} — ${val.name}`,
      description: val.desc,
      id: `${m.prefix}setmenu ${val.id}`,
    };
  });

  const buttons = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "☰ Pilih Variant Menu",
        sections: [{ title: "DAFTAR VARIANT MENU", rows }],
      }),
    },
  ];

  const bodyText =
    `🎨 *PENGATURAN TAMPILAN GLOBAL*\n\n` +
    `Menu utama dan command yang memakai sistem kartu terpusat akan mengikuti variant ini.\n\n` +
    `› Aktif saat ini : *V${current} — ${VARIANTS[current].name}*\n\n` +
    Object.values(VARIANTS)
      .map((v) => `  • *${m.prefix}setmenu ${v.id}* — ${v.emoji} ${v.name}`)
      .join("\n");

  try {
    const thumb = await fetchThumb("menu", false);
    if (!thumb) return m.reply(bodyText);
    await sock.sendButton(m.chat, thumb, bodyText, m, {
      buttons,
      footer: `${config.bot?.name || "Itadori Assistant"} • ${config.bot?.version || "v6 free"}`,
    });
  } catch {
    await m.reply(bodyText);
  }
}

export { pluginConfig as config, handler };
