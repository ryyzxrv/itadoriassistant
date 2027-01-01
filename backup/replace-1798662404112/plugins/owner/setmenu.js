/**
———–·「 Information 」·–———
✧ bot name: elysia assistant
✧ version: v6 free
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { fetchThumb, getAssetBuffer } from "../../src/lib/core/media.js";
import { getMenuVariant, setMenuVariant } from "../../src/lib/core/app-config.js";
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
    desc: "Banner gambar menu + tombol interaktif (default)",
    emoji: "✨",
  },
  2: {
    id: 2,
    name: "LOCATION MENU",
    desc: "Kartu lokasi dengan thumbnail + pemilih kategori",
    emoji: "📍",
  },
  3: {
    id: 3,
    name: "IMAGE CAPTION",
    desc: "Banner gambar dengan caption profil dan informasi bot",
    emoji: "🖼️",
  },
  4: {
    id: 4,
    name: "MINIMALIST TEXT",
    desc: "Teks bersih tanpa gambar (paling ringan & cepat)",
    emoji: "📝",
  },
  5: {
    id: 5,
    name: "RICHMENU (HTML)",
    desc: "Menu interaktif HTML dengan pencarian fitur & tema warna adaptif",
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
  const rawArg = String(m.args?.[0] || m.text || "").trim().split(/\s+/).at(-1) || "";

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

    try {
      await setMenuVariant(db, selected.id);
    } catch (error) {
      return m.reply(`❌ *Gagal mengubah menu*\n${error.message}`);
    }

    return m.reply(
      `✅ *MENU VARIANT DIUBAH*\n\n` +
        `${selected.emoji} *V${selected.id} — ${selected.name}*\n` +
        `_${selected.desc}_`
    );
  }

  const current = getMenuVariant(db, config);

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
    `🎨 *PENGATURAN TAMPILAN MENU*\n\n` +
    `› Aktif saat ini : *V${current} — ${VARIANTS[current].name}*\n\n` +
    Object.values(VARIANTS)
      .map((v) => `  • *${m.prefix}setmenu ${v.id}* — ${v.emoji} ${v.name}`)
      .join("\n");

  try {
    const thumb = (await fetchThumb("menu", false)) || getAssetBuffer("menu");
    await sock.sendButton(m.chat, thumb, bodyText, m, {
      buttons,
      footer: `${config.bot?.name || "Itadori Assistant"} • ${config.bot?.version || "v6 free"}`,
    });
  } catch {
    await m.reply(bodyText);
  }
}

export { pluginConfig as config, handler };
