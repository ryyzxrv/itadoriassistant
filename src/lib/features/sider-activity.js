import { findParticipantByNumber, getParticipantJid } from "../core/lid.js";
import { issueAutomaticGroupWarning } from "./group-warning.js";

const INACTIVE_SIDER_MS = 15 * 24 * 60 * 60 * 1000;

function participantIds(participant) {
  return [
    participant?.jid,
    participant?.id,
    participant?.lid,
    participant?.phoneNumber,
  ].filter((jid) => typeof jid === "string" && jid);
}

function getActivityKey(participant, chatStats, sender) {
  const ids = participantIds(participant);
  if (sender && !ids.includes(sender)) ids.unshift(sender);
  return (
    ids.find((jid) => Object.prototype.hasOwnProperty.call(chatStats, jid)) ||
    getParticipantJid(participant) ||
    ids[0]
  );
}

function getTimestamp(value) {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function getGroupMetadata(m, sock) {
  if (Array.isArray(m.groupMetadata?.participants)) return m.groupMetadata;
  return sock.groupMetadata(m.chat);
}

function seedMissingActivity(participants, chatStats, now) {
  for (const participant of participants) {
    const key = getActivityKey(participant, chatStats);
    if (!key || chatStats[key]) continue;
    chatStats[key] = {
      count: 0,
      lastChat: now,
      name: participant.notify || participant.name || null,
    };
  }
}

export async function initializeSiderActivity(m, sock, db) {
  if (!m?.isGroup) return;
  const groupMetadata = await getGroupMetadata(m, sock);
  const participants = groupMetadata.participants || [];
  const groupData = db.getGroup(m.chat) || {};
  const chatStats = { ...(groupData.chatStats || {}) };
  seedMissingActivity(participants, chatStats, Date.now());
  db.setGroup(m.chat, { chatStats });
}

export async function handleSiderActivity(m, sock, db) {
  if (!m?.isGroup || m.fromMe || m.isBot || m.isNewsletter || !m.sender) return;
  const command = String(m.command || "").toLowerCase();
  if (
    ["sider", "antisider"].includes(command) &&
    String(m.args?.[0] || "").toLowerCase() === "off"
  ) {
    return;
  }

  const groupData = db.getGroup(m.chat) || {};
  if (groupData.sider?.enabled !== true) return;

  const groupMetadata = await getGroupMetadata(m, sock);
  const participants = groupMetadata.participants || [];
  const now = Date.now();
  const chatStats = { ...(groupData.chatStats || {}) };
  seedMissingActivity(participants, chatStats, now);

  const senderParticipant =
    participants.find((participant) => participantIds(participant).includes(m.sender)) ||
    findParticipantByNumber(participants, m.sender);
  if (senderParticipant) {
    const senderKey = getActivityKey(senderParticipant, chatStats, m.sender);
    if (senderKey) {
      const current = chatStats[senderKey] || { count: 0, name: null };
      chatStats[senderKey] = {
        ...current,
        lastChat: now,
        name: m.pushName || current.name || null,
      };
    }
  }

  db.setGroup(m.chat, { chatStats });
  const siderWarnings = { ...(groupData.siderWarnings || {}) };
  const botJid = sock.user?.id?.split(":")[0];
  const botParticipant = botJid
    ? findParticipantByNumber(participants, `${botJid}@s.whatsapp.net`)
    : null;

  for (const participant of participants) {
    if (participant.admin || participant === botParticipant) continue;

    const activityKey = getActivityKey(
      participant,
      chatStats,
      participant === senderParticipant ? m.sender : undefined,
    );
    const lastChat = getTimestamp(chatStats[activityKey]?.lastChat);
    if (!activityKey || !lastChat || now - lastChat < INACTIVE_SIDER_MS) continue;
    if (getTimestamp(siderWarnings[activityKey]) === lastChat) continue;

    const targetUser = getParticipantJid(participant) || participant.id || participant.jid;
    const warning = await issueAutomaticGroupWarning(
      m,
      sock,
      db,
      targetUser,
      "Tidak mengirim pesan di grup selama 15 hari.",
    );
    if (warning.issued) {
      siderWarnings[activityKey] = lastChat;
      db.setGroup(m.chat, { siderWarnings });
    }
  }
}
