/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
import { TEBAK_BANKS, pickRandom, startTebakSession } from "../../src/lib/features/Itadori-tebak.js";

const pluginConfig = {
  name: "tebakkalimat",
  alias: ['tkalimat', 'peribahasa'],
  category: "tebak",
  description: "Main kuis Tebak Kalimat berhadiah Koin & EXP",
  usage: ".tebakkalimat",
  example: ".tebakkalimat",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 3, energi: 0, isEnabled: true,
};

async function handler(m, { sock }) {
  const item = pickRandom(TEBAK_BANKS.tebakkalimat);
  await startTebakSession(sock, m, {
    gameId: "tebakkalimat",
    title: "Tebak Kalimat",
    emoji: "📜",
    question: item.q,
    clueText: item.clue || "",
    answer: item.a,
    explanation: item.exp || "",
    durationSec: 60,
    rewardKoin: 1600,
    rewardExp: 320,
  });
}

export { pluginConfig as config, handler };
