/**
 * .pluginscheck — audit semua plugin (syntax, import, dry-run, verifikasi .gemini).
 * Hasil SELALU dikirim sebagai teks polos (tanpa gambar/link preview) biar nggak
 * kena "fetch failed" dari Baileys waktu bikin thumbnail link.
 */
import fs from "fs";
import path from "path";
import { generateWAMessageFromContent } from "@rexxhayanasidev/elaina-baileys";
import { runAudit, formatReport } from "../../src/lib/core/plugin-audit.js";

const config = {
  name: "pluginscheck",
  alias: ["checkplugins", "auditplugins", "plugincheck"],
  category: "owner",
  description: "Audit semua plugin: syntax, import, dry-run, dan verifikasi via .gemini",
  usage: ".pluginscheck [1-4 / syntax|dry|gemini|full] [folder] [--force]",
  example: ".pluginscheck full tools --force",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

const STAGES = { 1: "syntax", 2: "dry", 3: "gemini", 4: "full" };
const STAGE_NAMES = { syntax: "syntax", dry: "dry", gemini: "gemini", full: "full" };

const sessions = new Map(); // token menu (pilih 1-4) -> { sender, expires }
const SESSION_TTL = 2 * 60 * 1000;
const runningAudits = new Map(); // token audit yang lagi jalan -> { sender, chat, cancelState }

function newToken(sender) {
  const token = Math.random().toString(36).slice(2, 8);
  sessions.set(token, { sender, expires: Date.now() + SESSION_TTL });
  return token;
}

async function sendStopButton(m, sock, runToken) {
  const msg = generateWAMessageFromContent(
    m.chat,
    {
      interactiveMessage: {
        body: { text: "🛑 Pencet kalau mau hentikan audit ini di tengah jalan." },
        nativeFlowMessage: {
          buttons: [
            {
              name: "quick_reply",
              buttonParamsJson: JSON.stringify({
                display_text: "🛑 Stop Audit",
                id: `${m.prefix}pluginscheck stopaudit ${runToken}`,
              }),
            },
          ],
        },
      },
    },
    { quoted: m, userJid: sock.user.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

async function sendMenu(m, sock) {
  const token = newToken(m.sender);
  const row = (title, stage) => ({
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({
      display_text: title,
      id: `${m.prefix}pluginscheck run ${token} ${stage}`,
    }),
  });

  const msg = generateWAMessageFromContent(
    m.chat,
    {
      interactiveMessage: {
        body: {
          text:
            `🧪 *PLUGIN CHECK*\n\n` +
            `Pilih level audit (berlaku 2 menit):\n` +
            `1️⃣ Syntax saja — cepat\n` +
            `2️⃣ + Dry-run — jalanin handler-nya beneran (mock)\n` +
            `3️⃣ + Verifikasi via .gemini — buat yang error aja\n` +
            `4️⃣ Full — semuanya`,
        },
        nativeFlowMessage: {
          buttons: [
            row("1️⃣ Syntax", "syntax"),
            row("2️⃣ Dry-run", "dry"),
            row("3️⃣ Gemini verify", "gemini"),
            row("4️⃣ Full", "full"),
          ],
        },
      },
    },
    { quoted: m, userJid: sock.user.jid },
  );
  await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
}

function progressBar(done, total, width = 12) {
  const filled = total ? Math.round((done / total) * width) : 0;
  return "▓".repeat(filled) + "░".repeat(width - filled);
}

async function runAndReport(m, stage, { force, folder }, sock) {
  await m.react("🕕");
  const runToken = Math.random().toString(36).slice(2, 8);
  const cancelState = { cancelled: false, inFlight: new Set() };
  runningAudits.set(runToken, { sender: m.sender, chat: m.chat, cancelState });

  try {
    const started = Date.now();
    await sendStopButton(m, sock, runToken);
    const sent = await sock.sendMessage(m.chat, { text: `🧪 Audit *${stage}* dimulai...` }, { quoted: m });

    let lastEdit = 0;
    const onProgress = (done, total) => {
      const now = Date.now();
      // Di-edit paling sering tiap 1.5 detik (atau pas selesai), biar nggak
      // kena rate-limit/flood ke WhatsApp buat audit yg ribuan file.
      if (now - lastEdit < 1500 && done < total) return;
      lastEdit = now;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const elapsed = ((now - started) / 1000).toFixed(0);
      sock
        .sendMessage(m.chat, {
          text:
            `🧪 Audit *${stage}* berjalan...\n\n` +
            `${progressBar(done, total)} ${pct}%\n` +
            `» ${done}/${total} file diproses\n` +
            `» ${elapsed}s berjalan`,
          edit: sent.key,
        })
        .catch(() => {});
    };

    const result = await runAudit(stage, { force, folder, onProgress, cancelState });
    const totalTime = ((Date.now() - started) / 1000).toFixed(0);
    await sock
      .sendMessage(m.chat, {
        text: result.stopped
          ? `🛑 Audit *${stage}* dihentikan setelah ${totalTime}s. Laporan sejauh ini di bawah 👇`
          : `✅ Audit *${stage}* selesai dalam ${totalTime}s. Laporan di bawah 👇`,
        edit: sent.key,
      })
      .catch(() => {});

    const chunks = formatReport(STAGE_NAMES[stage], result);
    for (const chunk of chunks) {
      await m.reply(chunk); // teks polos, sengaja tanpa gambar/link biar nggak fetch failed
    }
    await m.react(result.error ? "⚠️" : "✅");
  } catch (err) {
    await m.react("❌");
    throw `❌ Audit gagal jalan.\n> _${err.message || err}_`;
  } finally {
    runningAudits.delete(runToken);
  }
}

async function stopAudit(m, sock, runToken) {
  const running = runningAudits.get(runToken);
  if (!running || running.sender !== m.sender) {
    return m.reply("❌ Audit ini udah nggak jalan (mungkin udah selesai duluan atau token-nya salah).");
  }

  const inFlightFiles = [...running.cancelState.inFlight];
  running.cancelState.cancelled = true; // nggak ambil file baru lagi; yang lagi jalan dibiarin kelar sendiri

  await m.reply(
    `🛑 Stop diminta. ${inFlightFiles.length} file yang lagi diproses barusan dikirim di bawah.\n` +
      `Audit bakal berhenti sebentar lagi, laporan sejauh ini nyusul.`,
  );

  for (const filePath of inFlightFiles) {
    try {
      await sock.sendMessage(
        m.chat,
        {
          document: fs.readFileSync(filePath),
          fileName: path.basename(filePath),
          mimetype: "application/javascript",
          caption: `📄 Lagi diproses pas di-stop: \`${path.relative(path.join(process.cwd(), "plugins"), filePath)}\``,
        },
        { quoted: m },
      );
    } catch (e) {
      await m.reply(`❌ Gagal kirim ${path.basename(filePath)}: ${e.message}`);
    }
  }
}

async function handler(m, { sock }) {
  const args = [...(m.args || [])];
  const force = args.includes("--force");
  const filtered = args.filter((a) => a !== "--force");

  // Dipanggil dari tombol Stop: .pluginscheck stopaudit <runToken>
  if (filtered[0] === "stopaudit") {
    return stopAudit(m, sock, filtered[1]);
  }

  // Dipanggil dari tombol: .pluginscheck run <token> <stage>
  if (filtered[0] === "run") {
    const [, token, stage] = filtered;
    const session = sessions.get(token);
    sessions.delete(token);
    if (!session || session.expires < Date.now() || session.sender !== m.sender) {
      return m.reply("❌ Menu ini sudah kedaluwarsa (>2 menit). Kirim ulang `.pluginscheck`.");
    }
    return runAndReport(m, stage, { force, folder: filtered[3] }, sock);
  }

  if (!filtered.length) return sendMenu(m, sock);

  const raw = filtered[0].toLowerCase();
  const stage = STAGES[raw] || (Object.values(STAGES).includes(raw) ? raw : null);
  if (!stage) {
    return m.reply(
      `❌ Pilihan nggak dikenal. Pakai salah satu:\n` +
        `\`${m.prefix}pluginscheck\` — menu tombol\n` +
        `\`${m.prefix}pluginscheck 1\` / \`syntax\`\n` +
        `\`${m.prefix}pluginscheck 2\` / \`dry\`\n` +
        `\`${m.prefix}pluginscheck 3\` / \`gemini\`\n` +
        `\`${m.prefix}pluginscheck 4\` / \`full\`\n\n` +
        `Tambahan: \`--force\` (ikutkan plugin owner), atau sebut folder: \`${m.prefix}pluginscheck full tools\``,
    );
  }

  const folder = filtered[1];
  return runAndReport(m, stage, { force, folder }, sock);
}

export { config, handler };
