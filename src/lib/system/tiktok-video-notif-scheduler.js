import { logger } from "../core/logger.js";
import { checkEnabledTikTokVideoGroups } from "../features/tiktok-video-notif.js";

const CHECK_INTERVAL_MS = 15 * 60 * 1000;

let timer = null;
let sock = null;
let checking = false;

async function runCheck() {
  if (!sock || checking) return;
  checking = true;
  try {
    await checkEnabledTikTokVideoGroups(sock);
  } catch (error) {
    logger.error("TikTokNotif", `Pemeriksaan berkala gagal: ${error.message}`);
  } finally {
    checking = false;
  }
}

function initTikTokVideoNotifScheduler(socket) {
  if (!socket) return;
  sock = socket;
  if (timer) return;

  void runCheck();
  timer = setInterval(() => {
    void runCheck();
  }, CHECK_INTERVAL_MS);
  logger.info("TikTokNotif", "Pemeriksaan video TikTok dijadwalkan setiap 15 menit.");
}

function stopTikTokVideoNotifScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
  sock = null;
}

export { initTikTokVideoNotifScheduler, stopTikTokVideoNotifScheduler };
