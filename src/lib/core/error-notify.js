// Kirim ringkasan error ke owner lewat WhatsApp. Dipakai dari 3 tempat:
// error per-command (handler.js), uncaughtException & unhandledRejection (index.js).
import config from "../../../config.js";
import { getDatabase } from "../data/database.js";

const recentErrors = new Map(); // errorKey -> timestamp terakhir dikirim
const DEDUPE_MS = 60_000; // error yang sama persis tidak di-spam ke owner tiap 1 menit

function ownerJids() {
  // global.owner nggak pernah diisi di manapun di kodebase ini (dead variable
  // dari fix sebelumnya). Sumber nomor owner yang asli: config.owner.number,
  // ditambah owner tambahan yang disimpan lewat database saat bot jalan.
  const fromConfig = config.owner?.number || [];
  let fromDb = [];
  try {
    const db = getDatabase();
    if (Array.isArray(db?.data?.owner)) fromDb = db.data.owner;
    const extra = db?.setting?.("ownerNumbers");
    if (Array.isArray(extra)) fromDb = fromDb.concat(extra);
  } catch {}

  const owners = [...fromConfig, ...fromDb];
  return [...new Set(
    owners
      .map((o) => String(o).replace(/[^0-9]/g, ""))
      .filter(Boolean),
  )].map((num) => `${num}@s.whatsapp.net`);
}

export async function notifyOwnerError({ source, command, chat, sender, error }) {
  try {
    const sock = global.sock;
    const jids = ownerJids();
    if (!sock || !jids.length) return;

    const message = error?.message || (typeof error === "string" ? error : String(error));
    const key = `${source}:${command || ""}:${message}`.slice(0, 300);
    const last = recentErrors.get(key);
    if (last && Date.now() - last < DEDUPE_MS) return; // sama persis, baru dikirim <1 menit lalu
    recentErrors.set(key, Date.now());

    const stack = error?.stack ? String(error.stack).split("\n").slice(0, 6).join("\n") : "-";
    const text =
      `🛑 *ERROR LOG*\n\n` +
      `» Sumber : ${source}\n` +
      (command ? `» Command : .${command}\n` : "") +
      (chat ? `» Chat : ${chat}\n` : "") +
      (sender ? `» Pengirim : ${sender}\n` : "") +
      `» Pesan : ${message}\n\n` +
      "```" + stack + "```";

    for (const jid of jids) {
      await sock.sendMessage(jid, { text }).catch(() => {});
    }
  } catch {
    // jangan sampai gagal notif owner malah bikin error baru
  }
}
