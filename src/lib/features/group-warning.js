import { findParticipantByNumber, getParticipantJid } from "../core/lid.js";

function participantIds(participant) {
  return [
    participant?.jid,
    participant?.id,
    participant?.lid,
    participant?.phoneNumber,
  ].filter((jid) => typeof jid === "string" && jid);
}

async function getGroupMetadata(m, sock) {
  if (Array.isArray(m.groupMetadata?.participants)) return m.groupMetadata;
  return sock.groupMetadata(m.chat);
}

export async function issueAutomaticGroupWarning(m, sock, db, targetUser, reason) {
  if (!m?.isGroup || !targetUser) return { issued: false, status: "invalid_target" };

  const groupMetadata = await getGroupMetadata(m, sock);
  const participants = groupMetadata.participants || [];
  const targetParticipant =
    participants.find((participant) => participantIds(participant).includes(targetUser)) ||
    findParticipantByNumber(participants, targetUser);

  if (!targetParticipant) return { issued: false, status: "not_member" };
  if (targetParticipant.admin) return { issued: false, status: "admin" };

  const botJid = sock.user?.id?.split(":")[0];
  if (
    botJid &&
    (participantIds(targetParticipant).some((jid) => jid.split("@")[0].split(":")[0] === botJid) ||
      findParticipantByNumber(participants, `${botJid}@s.whatsapp.net`) === targetParticipant)
  ) {
    return { issued: false, status: "bot" };
  }

  const targetJid = getParticipantJid(targetParticipant) || targetUser;
  const groupData = db.getGroup(m.chat) || {};
  const warnings = { ...(groupData.warnings || {}) };
  const warningKey =
    Object.keys(warnings).find(
      (jid) => findParticipantByNumber(participants, jid) === targetParticipant,
    ) || targetJid;
  const userWarnings = Array.isArray(warnings[warningKey]) ? [...warnings[warningKey]] : [];
  userWarnings.push({
    reason,
    by: sock.user?.id || "bot",
    time: Date.now(),
  });
  warnings[warningKey] = userWarnings;
  db.setGroup(m.chat, { warnings });

  const warnCount = userWarnings.length;
  const maxWarns = Math.max(1, Number(groupData.maxWarnings) || 3);
  const targetName = targetJid.split("@")[0];
  const sendWarningMessage = (text) =>
    sock.sendMessage(m.chat, { text, mentions: [targetJid] });

  if (warnCount >= maxWarns) {
    try {
      await sock.groupParticipantsUpdate(m.chat, [targetJid], "remove");
    } catch (error) {
      console.warn(`[GroupWarning] Gagal mengeluarkan ${targetJid} dari ${m.chat}: ${error.message}`);
      await sendWarningMessage(
        `🚨 *BATAS WARNING TERCAPAI*\n\n` +
          `@${targetName} mencapai batas *${warnCount}/${maxWarns}*, tetapi bot tidak dapat mengeluarkannya. Pastikan bot admin grup.`,
      );
      return { issued: true, warnCount, maxWarns, kickFailed: true };
    }

    delete warnings[warningKey];
    db.setGroup(m.chat, { warnings });
    await sendWarningMessage(
      `🚨 *MAX WARNING TERCAPAI*\n\n` +
        `@${targetName} dikeluarkan dari grup karena mencapai batas pelanggaran.\n\n` +
        `> Warning: *${warnCount}/${maxWarns}*\n` +
        `> Alasan terakhir: *${reason}*`,
    );
    return { issued: true, warnCount, maxWarns, kicked: true };
  }

  await sendWarningMessage(
    `⚠️ *PERINGATAN DIBERIKAN*\n\n` +
      `@${targetName} menerima Surat Peringatan (SP${warnCount}).\n\n` +
      `> Warning ke: *${warnCount}/${maxWarns}*\n` +
      `> Alasan: *${reason}*\n\n` +
      `_${maxWarns - warnCount} warning lagi = kick otomatis_`,
  );
  return { issued: true, warnCount, maxWarns };
}
