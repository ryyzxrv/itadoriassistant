/**
 * ============================================================
 *  swch.js — WhatsApp Channel (Newsletter) Status Manager
 * ============================================================
 *  Adaptasi dari modul library Baileys "newsletter-status"
 *  (swch_original.js, md5 bbdb0f076489830e5d3c923e50d4d268)
 *  menjadi plugin biasa (ESM) untuk bot Itadori / GetoDeluxe.
 *
 *  Mapping import (asli -> plugin):
 *    - WAProto/index.js      -> proto dari "@rexxhayanasidev/elaina-baileys"
 *    - Utils/generics.js     -> encodeNewsletterMessage, generateMessageIDV2
 *    - Utils/messages.js     -> generateWAMessage, normalizeMessageContent
 *    - modern-messages.js    -> TIDAK ADA di elaina-baileys, diganti passthrough shim
 *    - Types/Message.js      -> WAMessageStatus
 *    - WABinary/*            -> getBinaryNodeChild(ren), S_WHATSAPP_NET, isJidNewsletter
 *
 *  Socket: sock dari makeWASocket("@rexxhayanasidev/elaina-baileys") menyediakan ws.on/off,
 *  query, sendNode, waitForMessage, authState, waUploadToServer.
 *
 *  Perintah:
 *    .swch <teks>                      kirim status teks ke channel
 *    .swch <caption> (reply media)     kirim status gambar/video/gif/audio
 *    .swch set <jid>                   simpan channel default
 *    .swch cek | del                   lihat / hapus channel tersimpan
 *    .swch list [jid]                  lihat status terakhir (+server_id)
 *    .swch react <server_id> <emoji>   react status (tanpa emoji = hapus react)
 *    .swch hapus <status_id>           hapus status milik bot
 * ============================================================
 */

import fs from "fs";
import path from "path";
import {
  proto,
  generateWAMessage,
  normalizeMessageContent,
  encodeNewsletterMessage,
  generateMessageIDV2,
  getBinaryNodeChild,
  getBinaryNodeChildren,
  S_WHATSAPP_NET,
  isJidNewsletter,
  WAMessageStatus,
  downloadMediaMessage,
  getContentType,
} from "@rexxhayanasidev/elaina-baileys";

const pluginConfig = {
  name: "swch",
  alias: ["swchannel", "sendch", "chstatus"],
  category: "tools",
  description: "Kirim / lihat / react / hapus status WhatsApp Channel (newsletter) pakai akun bot",
  usage: ".swch <teks> | .swch set <jid> | .swch list | .swch react <server_id> <emoji> | .swch hapus <status_id>",
  example: ".swch Halo dunia | .swch set 120363xxx@newsletter | .swch list | .swch react 123456789 🔥",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

/* ============================================================
 *  SETTINGS — simpan channel default (database/swch-settings.json)
 * ============================================================ */

const SETTINGS_FILE = path.join(process.cwd(), "database", "swch-settings.json");

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")) || {};
  } catch {
    return {};
  }
}

function saveSettings(next) {
  try {
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2));
  } catch {
    /* abaikan error tulis file */
  }
}

function getSavedChannel() {
  return readSettings().channel || "";
}

function setSavedChannel(jid) {
  const s = readSettings();
  s.channel = jid || "";
  saveSettings(s);
}

/* ============================================================
 *  LIBRARY — newsletter-status (di-inline dari swch_original.js)
 * ============================================================ */

const NEWSLETTER_STATUS_MEDIA_TYPES = new Set(["audio", "gif", "image", "video"]);
const NEWSLETTER_STATUS_WEB_MEDIA_TYPES = new Set(["image", "video"]);
const NEWSLETTER_STATUS_INTERACTIONS = new Set(["question", "question_response", "question_reshare"]);
const NEWSLETTER_STATUS_CALLBACK_EVENTS = ["CB:ack", "CB:status", "CB:iq", "CB:notification", "CB:message"];
const NEWSLETTER_STATUS_EDIT_REACTION_REVOKE = "7";
const NEWSLETTER_STATUS_EDIT_ADMIN_REVOKE = "8";
const NEWSLETTER_STATUS_ACK_CLASS = "status";
const NEWSLETTER_STATUS_ACK_TIMEOUT_MS = 20000;
const NEWSLETTER_STATUS_SERVER_ID_TIMEOUT_MS = 8000;

// elaina-baileys tidak punya prepareModernMessageContent (modern-messages.js).
// Untuk konten standar (text/image/video/audio) passthrough aman.
const prepareModernMessageContent = (c) => c;

const isPresent = (v) => v !== undefined && v !== null && v !== "";

const readIntAttr = (attrs, key) => {
  if (!isPresent(attrs?.[key])) return undefined;
  const parsed = Number.parseInt(String(attrs[key]), 10);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const assertNewsletterJid = (jid) => {
  if (!isJidNewsletter(jid)) throw new TypeError("Target status channel harus JID @newsletter");
};

const assertInteraction = (interactionType) => {
  if (interactionType !== undefined && !NEWSLETTER_STATUS_INTERACTIONS.has(interactionType)) {
    throw new TypeError(`Tipe interaksi status channel tidak didukung: ${interactionType}`);
  }
};

const assertMediaType = (mediaType) => {
  if (mediaType !== undefined && !NEWSLETTER_STATUS_MEDIA_TYPES.has(mediaType)) {
    throw new TypeError(`Tipe media status channel tidak didukung: ${mediaType}`);
  }
};

export const NEWSLETTER_SERVER_ID_MIN = 99;
export const NEWSLETTER_SERVER_ID_MAX = 2147476647;

export const toNewsletterServerId = (value, label) => {
  const parsed = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(parsed) || parsed < NEWSLETTER_SERVER_ID_MIN || parsed > NEWSLETTER_SERVER_ID_MAX) {
    throw new TypeError(
      `${JSON.stringify(value)} bukan newsletter server id${label ? ` untuk ${label}` : ""}; ` +
        `rentang server ${NEWSLETTER_SERVER_ID_MIN}..${NEWSLETTER_SERVER_ID_MAX}, ` +
        `ambil dari .swch list atau dari status yang sudah terkirim`,
    );
  }
  return String(parsed);
};

const toServerId = (value, label) => toNewsletterServerId(value, label);

const buildMetaNode = ({ interactionType, parentServerId, responseServerId, aiContent }) => {
  assertInteraction(interactionType);

  const attrs = {};
  if (interactionType) {
    attrs.interaction_type = interactionType;
    if (interactionType === "question_reshare") {
      if (!isPresent(parentServerId)) throw new TypeError("question_reshare butuh parentServerId");
      if (!isPresent(responseServerId)) throw new TypeError("question_reshare butuh responseServerId");
      attrs.parent_server_id = toServerId(parentServerId, "parentServerId");
      attrs.response_server_id = String(responseServerId);
    } else if (interactionType === "question_response" && isPresent(responseServerId)) {
      attrs.response_server_id = String(responseServerId);
    }
  }

  if (!interactionType && !aiContent) return undefined;

  return {
    tag: "meta",
    attrs,
    content: aiContent ? [{ tag: "ai_content", attrs: {}, content: undefined }] : undefined,
  };
};

const withNewsletterStatusAttribution = (content) => {
  const attrType = proto?.StatusAttribution?.Type?.NEWSLETTER_STATUS;
  if (attrType === undefined) return content;
  return {
    ...content,
    contextInfo: {
      statusAttributions: [{ type: attrType }],
      featureEligibilities: { canBeReshared: true },
      ...(content?.contextInfo || {}),
    },
  };
};

const snapshotCallbackNode = (event, node) => ({
  event,
  tag: node?.tag,
  attrs: node?.attrs || {},
  children: Array.isArray(node?.content)
    ? node.content.map((child) => ({ tag: child?.tag, attrs: child?.attrs || {} }))
    : [],
});

const collectStatusCallbacks = (sock) => {
  const frames = [];
  const listeners = [];

  for (const event of NEWSLETTER_STATUS_CALLBACK_EVENTS) {
    const listener = (node) => {
      if (frames.length >= 40) return;
      frames.push(snapshotCallbackNode(event, node));
    };
    sock.ws.on(event, listener);
    listeners.push([event, listener]);
  }

  return {
    frames,
    stop: () => {
      for (const [event, listener] of listeners) {
        sock.ws.off(event, listener);
      }
    },
  };
};

export const parseNewsletterStatusAck = (node, { jid, messageId } = {}) => {
  if (!node || typeof node !== "object") throw new TypeError("Newsletter status ack node wajib ada");
  if (node.tag !== "ack") {
    const error = new Error(`Newsletter status mengharapkan <ack>, dapat <${node.tag}>`);
    error.data = node;
    throw error;
  }

  const attrs = node.attrs || {};
  if (attrs.class !== undefined && attrs.class !== NEWSLETTER_STATUS_ACK_CLASS) {
    const error = new Error(`Newsletter status ack class "${attrs.class}", seharusnya "${NEWSLETTER_STATUS_ACK_CLASS}"`);
    error.data = node;
    throw error;
  }
  if (isPresent(messageId) && isPresent(attrs.id) && attrs.id !== messageId) {
    const error = new Error(`Newsletter status ack id mismatch: ${attrs.id} != ${messageId}`);
    error.data = node;
    throw error;
  }
  if (isPresent(jid) && isPresent(attrs.from) && attrs.from !== jid) {
    const error = new Error(`Newsletter status ack from mismatch: ${attrs.from} != ${jid}`);
    error.data = node;
    throw error;
  }

  return {
    class: attrs.class,
    from: attrs.from,
    id: attrs.id,
    t: readIntAttr(attrs, "t"),
    serverId: readIntAttr(attrs, "server_id"),
    edit: attrs.edit,
    error: isPresent(attrs.error) ? String(attrs.error) : undefined,
    applicationError: readIntAttr(attrs, "application_error"),
    backoff: readIntAttr(attrs, "backoff"),
    node,
  };
};

/**
 * Ack membawa from/class/id/t saja; server_id datang terpisah lewat stanza
 * <status> yang dikirim server kembali ke publisher. React/revoke butuh id
 * itu, jadi tunggu sebentar echo-nya daripada mengembalikan undefined.
 */
const waitForNewsletterStatusServerId = (sock, { jid, messageId, timeoutMs = 8000 }) => {
  let settle;
  const promise = new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sock.ws.off("CB:status", onStatus);
      resolve(value);
    };
    const onStatus = (node) => {
      if (node?.tag !== "status") return;
      const attrs = node.attrs || {};
      if (isPresent(jid) && isPresent(attrs.from) && attrs.from !== jid) return;
      if (isPresent(messageId) && isPresent(attrs.id) && attrs.id !== messageId) return;
      const serverId = readIntAttr(attrs, "server_id");
      if (serverId !== undefined) finish({ serverId, node });
    };
    const timer = setTimeout(() => finish(undefined), timeoutMs);
    sock.ws.on("CB:status", onStatus);
    settle = finish;
  });
  promise.cancel = () => settle(undefined);
  return promise;
};

const assertStatusServerResponse = (response, { jid, messageId, callbacks = [] }) => {
  if (!response) {
    const suffix = callbacks.length
      ? `; callbacks=${JSON.stringify(callbacks)}`
      : "; tidak ada callback ack/status/iq/notification/message yang teramati";
    const error = new Error(`ACK server newsletter status timeout untuk ${messageId}${suffix}`);
    error.data = { messageId, callbacks };
    throw error;
  }

  const ack = parseNewsletterStatusAck(response, { jid, messageId });
  if (ack.error) {
    const details = [
      ack.applicationError !== undefined ? `application_error=${ack.applicationError}` : undefined,
      ack.backoff !== undefined ? `backoff=${ack.backoff}` : undefined,
    ]
      .filter(Boolean)
      .join(", ");
    const hint =
      ack.error === "403" || ack.error === "401" || ack.error === "not-authorized" || ack.error === "forbidden"
        ? "; channel mungkin tidak punya izin status (bukan admin / tanpa akses posting)"
        : "";
    const error = new Error(`Status newsletter ditolak server (${ack.error})${details ? `: ${details}` : ""}${hint}`);
    error.data = ack;
    throw error;
  }

  return ack;
};

const resolveStatusPayload = ({ message, payload }) => {
  if (payload !== undefined) {
    if (!(payload instanceof Uint8Array)) throw new TypeError("Payload status newsletter harus Uint8Array");
    return payload;
  }
  if (!message || typeof message !== "object") throw new TypeError("Pesan status newsletter wajib ada");
  return encodeNewsletterMessage(message);
};

const buildNewsletterStatusNode = ({
  jid,
  message,
  payload,
  messageId,
  mediaType,
  mediaId,
  mediaHandle,
  parentServerId,
  responseServerId,
  interactionType,
  aiContent,
}) => {
  assertNewsletterJid(jid);
  if (!messageId) throw new TypeError("messageId status newsletter wajib ada");
  assertMediaType(mediaType);
  assertInteraction(interactionType);

  const handle = isPresent(mediaHandle) ? mediaHandle : mediaId;
  if (isPresent(handle) && !mediaType) {
    throw new TypeError("mediaId butuh status media newsletter");
  }
  if (mediaType && !isPresent(handle)) {
    throw new TypeError("Media status newsletter asli butuh media handle dari upload newsletter");
  }
  if (interactionType === "question_reshare" && !mediaType) {
    throw new TypeError("question_reshare butuh media");
  }
  if (interactionType === "question_response") {
    if (mediaType) throw new TypeError("question_response dipublikasi sebagai status teks");
    if (!isPresent(parentServerId)) throw new TypeError("question_response butuh parentServerId");
  }

  const attrs = {
    to: jid,
    id: messageId,
    type: mediaType ? "media" : "text",
  };
  if (mediaType) attrs.media_id = String(handle);
  if (interactionType === "question_response") {
    attrs.server_id = toServerId(parentServerId, "parentServerId");
  }

  const content = [
    {
      tag: "plaintext",
      attrs: mediaType ? { mediatype: mediaType } : {},
      content: resolveStatusPayload({ message, payload }),
    },
  ];

  const metaNode = buildMetaNode({ interactionType, parentServerId, responseServerId, aiContent });
  if (metaNode) content.push(metaNode);

  return { tag: "status", attrs, content };
};

const buildNewsletterStatusReactionNode = ({ jid, messageId, parentServerId, reaction }) => {
  assertNewsletterJid(jid);
  if (!messageId) throw new TypeError("messageId reaksi status newsletter wajib ada");
  if (!isPresent(parentServerId)) {
    throw new TypeError("Reaksi status newsletter butuh parentServerId");
  }

  const isRevoke = !isPresent(reaction);
  const attrs = {
    to: jid,
    id: messageId,
    server_id: toServerId(parentServerId, "parentServerId"),
    type: "reaction",
  };
  if (isRevoke) attrs.edit = NEWSLETTER_STATUS_EDIT_REACTION_REVOKE;

  return {
    tag: "status",
    attrs,
    content: [
      {
        tag: "reaction",
        attrs: isRevoke ? {} : { code: reaction },
        content: undefined,
      },
    ],
  };
};

const buildNewsletterStatusRevokeNode = ({ jid, statusId }) => {
  assertNewsletterJid(jid);
  if (!statusId) throw new TypeError("Revoke status newsletter butuh status id");

  return {
    tag: "status",
    attrs: {
      to: jid,
      id: statusId,
      type: "text",
      edit: NEWSLETTER_STATUS_EDIT_ADMIN_REVOKE,
    },
    content: [{ tag: "plaintext", attrs: {}, content: undefined }],
  };
};

const sendStatusNode = async (sock, node, { jid, messageId, timeoutMs }) => {
  const diagnostics = collectStatusCallbacks(sock);
  const responsePromise = sock.waitForMessage(messageId, timeoutMs);

  try {
    await sock.sendNode(node);
    const response = await responsePromise;
    return assertStatusServerResponse(response, { jid, messageId, callbacks: diagnostics.frames });
  } finally {
    diagnostics.stop();
  }
};

const SILENT_LOGGER = {
  level: "silent",
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {},
  child() {
    return SILENT_LOGGER;
  },
};

const SENDER_CONFIG = {
  logger: SILENT_LOGGER,
  mediaCache: undefined,
  options: {},
};

const makeNewsletterStatusSender = (sock, config = {}) => async (jid, content, options = {}) => {
  assertNewsletterJid(jid);
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    throw new TypeError("Konten status newsletter harus object");
  }

  const userJid = sock.authState?.creds?.me?.id;
  if (!userJid) throw new TypeError("Bot belum terautentikasi");

  const {
    mediaId,
    mediaHandle: requestedMediaHandle,
    parentServerId,
    responseServerId,
    interactionType: requestedInteractionType,
    aiContent,
    statusAttribution = true,
    messageId: requestedMessageId,
    ackTimeoutMs,
    resolveServerId,
    serverIdTimeoutMs,
    ...messageOptions
  } = options;

  let uploadedMediaHandle;
  const upload = async (...args) => {
    const result = await sock.waUploadToServer(...args);
    if (args[1]?.newsletter) {
      uploadedMediaHandle =
        result?.handle ?? result?.media_id ?? result?.mediaId ?? result?.fbid ?? uploadedMediaHandle;
    }
    return result;
  };

  const preparedContent = prepareModernMessageContent(content);
  const fullMsg = await generateWAMessage(
    jid,
    statusAttribution ? withNewsletterStatusAttribution(preparedContent) : preparedContent,
    {
      logger: config.logger,
      userJid,
      upload,
      mediaCache: config.mediaCache,
      options: config.options,
      ...messageOptions,
      messageId: requestedMessageId || generateMessageIDV2(userJid),
    },
  );

  const normalized = normalizeMessageContent(fullMsg.message);
  const mediaType = getNewsletterStatusMediaType(fullMsg.message);
  if (!mediaType && (normalized?.documentMessage || normalized?.stickerMessage)) {
    throw new TypeError("Status channel asli mendukung text, image, video, gif, dan audio saja");
  }
  if (mediaType && !NEWSLETTER_STATUS_WEB_MEDIA_TYPES.has(mediaType)) {
    config.logger?.warn?.(
      { mediaType },
      "tipe media ini tidak dipublikasi WhatsApp Web sendiri, server bisa menolaknya",
    );
  }

  const interactionType = requestedInteractionType || (content.question ? "question" : undefined);

  const node = buildNewsletterStatusNode({
    jid,
    message: fullMsg.message,
    messageId: fullMsg.key.id,
    mediaType,
    mediaHandle: requestedMediaHandle ?? mediaId ?? uploadedMediaHandle,
    parentServerId,
    responseServerId,
    interactionType,
    aiContent,
  });

  const echo =
    resolveServerId === false
      ? null
      : waitForNewsletterStatusServerId(sock, {
          jid,
          messageId: fullMsg.key.id,
          timeoutMs: serverIdTimeoutMs ?? NEWSLETTER_STATUS_SERVER_ID_TIMEOUT_MS,
        });

  let ack;
  try {
    ack = await sendStatusNode(sock, node, {
      jid,
      messageId: fullMsg.key.id,
      timeoutMs: ackTimeoutMs ?? NEWSLETTER_STATUS_ACK_TIMEOUT_MS,
    });
  } catch (error) {
    echo?.cancel();
    throw error;
  }

  const delivered = echo ? await echo : undefined;

  fullMsg.status = WAMessageStatus.SERVER_ACK;
  fullMsg.newsletterStatusServerId = ack.serverId ?? delivered?.serverId;
  fullMsg.newsletterStatusAck = ack;
  fullMsg.newsletterStatusResponse = ack.node;
  if (delivered) fullMsg.newsletterStatusDelivered = delivered.node;
  return fullMsg;
};

const makeNewsletterStatusReactionSender = (sock) => async (jid, parentServerId, reaction, options = {}) => {
  assertNewsletterJid(jid);
  const userJid = sock.authState?.creds?.me?.id;
  if (!userJid) throw new TypeError("Bot belum terautentikasi");

  const messageId = options.messageId || generateMessageIDV2(userJid);
  const node = buildNewsletterStatusReactionNode({ jid, messageId, parentServerId, reaction });
  const ack = await sendStatusNode(sock, node, {
    jid,
    messageId,
    timeoutMs: options.ackTimeoutMs ?? NEWSLETTER_STATUS_ACK_TIMEOUT_MS,
  });

  return {
    key: {
      remoteJid: jid,
      fromMe: true,
      id: messageId,
    },
    status: WAMessageStatus.SERVER_ACK,
    newsletterStatusServerId: ack.serverId,
    newsletterStatusAck: ack,
    newsletterStatusResponse: ack.node,
  };
};

const makeNewsletterStatusRevokeSender = (sock) => async (jid, statusId, options = {}) => {
  assertNewsletterJid(jid);
  const userJid = sock.authState?.creds?.me?.id;
  if (!userJid) throw new TypeError("Bot belum terautentikasi");

  const node = buildNewsletterStatusRevokeNode({ jid, statusId });
  const ack = await sendStatusNode(sock, node, {
    jid,
    messageId: statusId,
    timeoutMs: options.ackTimeoutMs ?? NEWSLETTER_STATUS_ACK_TIMEOUT_MS,
  });

  return {
    key: {
      remoteJid: jid,
      fromMe: true,
      id: statusId,
    },
    status: WAMessageStatus.SERVER_ACK,
    newsletterStatusAck: ack,
    newsletterStatusResponse: ack.node,
  };
};

const getNewsletterStatusMediaType = (message) => {
  const content = normalizeMessageContent(message);
  if (content?.imageMessage) return "image";
  if (content?.videoMessage) return content.videoMessage.gifPlayback ? "gif" : "video";
  if (content?.audioMessage) return "audio";
  return undefined;
};

const decodeStatusPayload = (plaintext) => {
  const bytes = plaintext?.content;
  if (!bytes || Array.isArray(bytes)) return undefined;
  return proto.Message.decode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
};

const parseStatusNode = (status) => {
  const plaintext = getBinaryNodeChild(status, "plaintext");
  const reaction = getBinaryNodeChild(status, "reaction");
  const meta = getBinaryNodeChild(status, "meta");
  const reactions = getBinaryNodeChild(status, "reactions");
  const viewsCount = getBinaryNodeChild(status, "views_count");
  const responsesCount = getBinaryNodeChild(status, "responses_count");
  return {
    id: status.attrs?.id,
    serverId: readIntAttr(status.attrs, "server_id"),
    t: readIntAttr(status.attrs, "t"),
    isSender: status.attrs?.is_sender === "true",
    type: status.attrs?.type,
    edit: status.attrs?.edit,
    mediaType: plaintext?.attrs?.mediatype,
    interactionType: meta?.attrs?.interaction_type,
    reaction: reaction ? (reaction.attrs?.code ?? "") : undefined,
    paidPartnership: meta ? !!getBinaryNodeChild(meta, "paid_partnership") : false,
    aiContent: meta ? !!getBinaryNodeChild(meta, "ai_content") : false,
    reactionCounts: reactions
      ? getBinaryNodeChildren(reactions, "reaction").map((entry) => ({
          code: entry.attrs?.code,
          count: readIntAttr(entry.attrs, "count"),
        }))
      : undefined,
    viewsCount: readIntAttr(viewsCount?.attrs, "count"),
    responsesCount: readIntAttr(responsesCount?.attrs, "count"),
    message: decodeStatusPayload(plaintext),
    node: status,
  };
};

const parseNewsletterStatusesResponse = (node) => {
  const statuses = getBinaryNodeChild(node, "statuses");
  if (!statuses) {
    const children = Array.isArray(node?.content) ? node.content.map((c) => c?.tag) : [];
    const error = new Error(`Respons statuses tanpa child <statuses>, dapat [${children.join(", ")}]`);
    error.data = node;
    throw error;
  }

  return {
    jid: statuses.attrs?.jid,
    t: readIntAttr(statuses.attrs, "t"),
    statuses: getBinaryNodeChildren(statuses, "status").map(parseStatusNode),
  };
};

const makeNewsletterStatusFetcher = (sock) => async (jid, options = {}) => {
  assertNewsletterJid(jid);

  const { count = 20, before, after, viewRole } = options;
  const attrs = { type: "jid", jid };
  if (isPresent(viewRole)) attrs.view_role = String(viewRole).toLowerCase();
  attrs.count = String(count);
  if (isPresent(before)) attrs.before = toServerId(before, "before");
  else if (isPresent(after)) attrs.after = toServerId(after, "after");

  const result = await sock.query({
    tag: "iq",
    attrs: {
      to: S_WHATSAPP_NET,
      xmlns: "newsletter",
      type: "get",
    },
    content: [{ tag: "statuses", attrs, content: undefined }],
  });

  return parseNewsletterStatusesResponse(result);
};

/* ============================================================
 *  HANDLER
 * ============================================================ */

// jid channel WA: <digits>-<digits>@newsletter (bisa juga digits saja)
const JID_RE = /^\d+(?:-\d+)*@newsletter$/;

const findJidArg = (args) => args.find((a) => JID_RE.test(a));

function extractStatusText(c) {
  const m = c || {};
  return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || "";
}

function statusPreview(status) {
  const c = normalizeMessageContent(status.message) || {};
  const text = extractStatusText(c);
  const mediaType = c.imageMessage
    ? "image"
    : c.videoMessage?.gifPlayback
      ? "gif"
      : c.videoMessage
        ? "video"
        : c.audioMessage
          ? "audio"
          : "text";
  const when = status.t
    ? new Date(status.t * 1000).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })
    : "?";
  const preview = text ? `\n    "${text.slice(0, 90).replace(/\s+/g, " ")}"` : "";
  const mine = status.isSender ? " [milik bot]" : "";
  const views = status.viewsCount !== undefined ? ` | ${status.viewsCount} views` : "";
  return `id \`${status.id}\` | server_id \`${status.serverId ?? "-"}\` | ${mediaType}${mine} | ${when}${views}${preview}`;
}

async function buildStatusContent(m, caption) {
  let src = null;
  if (m.quoted?.message) {
    src = { key: m.quoted.key, message: m.quoted.message };
  } else if (m.message && (m.isImage || m.isVideo || m.isAudio)) {
    src = { key: m.key, message: m.message };
  }
  if (!src) return null;

  const type = getContentType(src.message);
  if (!type) return null;
  const inner = src.message[type] || {};

  if (type === "stickerMessage") {
    throw new TypeError("Sticker tidak didukung status channel (text/gambar/video/gif/audio saja)");
  }
  if (type === "documentMessage") {
    throw new TypeError("Dokumen tidak didukung status channel (text/gambar/video/gif/audio saja)");
  }
  if (!["imageMessage", "videoMessage", "audioMessage"].includes(type)) return null;

  const buffer = await downloadMediaMessage(src, "buffer", {});
  if (!buffer) throw new Error("Gagal download media");

  if (type === "imageMessage") return { image: buffer, caption };
  if (type === "videoMessage") {
    return inner.gifPlayback ? { video: buffer, gifPlayback: true, caption } : { video: buffer, caption };
  }
  return { audio: buffer, mimetype: inner.mimetype || "audio/mpeg", ptt: !!inner.ptt };
}

function usageText(m) {
  return [
    "📢 *SWCH — Status WhatsApp Channel*",
    "",
    "Kirim / lihat / react / hapus status channel pakai akun bot:",
    `• \`${m.prefix}swch <teks>\` — kirim status teks`,
    `• Reply gambar/video/audio lalu \`${m.prefix}swch <caption>\` — kirim status media`,
    `• \`${m.prefix}swch set <jid@newsletter>\` — simpan channel default`,
    `• \`${m.prefix}swch cek\` — lihat channel tersimpan`,
    `• \`${m.prefix}swch del\` — hapus channel tersimpan`,
    `• \`${m.prefix}swch list [jid]\` — status terakhir channel (ambil server_id)`,
    `• \`${m.prefix}swch react <server_id> <emoji>\` — react (tanpa emoji = hapus react)`,
    `• \`${m.prefix}swch hapus <status_id>\` — hapus status milik bot`,
    "",
    "Target otomatis: channel tempat perintah dikirim, atau jid di perintah, atau channel tersimpan.",
    "⚠️ Server bisa menolak kalau bot bukan admin channel / channel tidak punya izin posting status.",
  ].join("\n");
}

async function handler(m, { sock }) {
  const args = (Array.isArray(m.args) ? m.args : []).map((a) => String(a));
  const sub = (args[0] || "").toLowerCase();
  const hasMedia = !!(m.quoted?.message || (m.message && (m.isImage || m.isVideo || m.isAudio)));

  try {
    /* --- bantuan --- */
    if (!args.length && !hasMedia) {
      await m.reply(usageText(m));
      return;
    }

    /* --- kelola channel tersimpan --- */
    if (sub === "set") {
      const jid = findJidArg(args);
      if (!jid) {
        await m.reply(`⚠️ Format salah.\nContoh: \`${m.prefix}swch set 1203630255xxxxx@newsletter\``);
        return;
      }
      setSavedChannel(jid);
      await m.reply(`✅ Channel default tersimpan:\n${jid}`);
      return;
    }
    if (sub === "cek") {
      const jid = getSavedChannel();
      await m.reply(
        jid
          ? `📌 Channel default:\n${jid}`
          : `📭 Belum ada channel tersimpan. Set dulu: \`${m.prefix}swch set <jid>\``,
      );
      return;
    }
    if (sub === "del") {
      if (!getSavedChannel()) {
        await m.reply("📭 Tidak ada channel tersimpan.");
        return;
      }
      setSavedChannel("");
      await m.reply("🗑️ Channel default dihapus.");
      return;
    }

    /* --- resolve target channel --- */
    const jidArg = findJidArg(args);
    const target = jidArg || (m.isNewsletter ? m.chat : "") || getSavedChannel();
    if (!target || !isJidNewsletter(target)) {
      await m.reply(
        `⚠️ Target channel belum ada. Kirim perintah di dalam channel, atau set dulu:\n` +
          `\`${m.prefix}swch set <jid@newsletter>\``,
      );
      return;
    }

    /* --- list status channel --- */
    if (sub === "list") {
      const fetchStatuses = makeNewsletterStatusFetcher(sock);
      const res = await fetchStatuses(target, { count: 10 });
      if (!res.statuses?.length) {
        await m.reply(`📭 Tidak ada status di channel ini.`);
        return;
      }
      const lines = res.statuses.map((s, i) => `${i + 1}. ${statusPreview(s)}`);
      await m.reply(
        `📋 *Status terakhir — ${target}*\n\n${lines.join("\n")}\n\n` +
          `Ambil \`server_id\` untuk \`${m.prefix}swch react\`, atau \`id\` untuk \`${m.prefix}swch hapus\`.`,
      );
      return;
    }

    /* --- react status channel --- */
    if (sub === "react") {
      const serverId = args[1];
      if (!serverId) {
        await m.reply(
          `⚠️ Format: \`${m.prefix}swch react <server_id> <emoji>\`\n(server_id lihat di \`${m.prefix}swch list\`)`,
        );
        return;
      }
      const emoji = args[2] || undefined; // tanpa emoji = hapus reaksi
      const sendReaction = makeNewsletterStatusReactionSender(sock);
      const res = await sendReaction(target, serverId, emoji);
      await m.reply(
        `${emoji ? `✅ Reaksi ${emoji} terkirim` : "🗑️ Reaksi dihapus"}\n` +
          `• server_id: \`${serverId}\`` +
          (res?.key?.id ? `\n• id reaksi: \`${res.key.id}\`` : ""),
      );
      return;
    }

    /* --- hapus status milik bot --- */
    if (sub === "hapus") {
      const statusId = args[1];
      if (!statusId) {
        await m.reply(
          `⚠️ Format: \`${m.prefix}swch hapus <status_id>\`\n(status_id = kolom \`id\` di \`${m.prefix}swch list\`)`,
        );
        return;
      }
      const sendRevoke = makeNewsletterStatusRevokeSender(sock);
      await sendRevoke(target, statusId);
      await m.reply(`🗑️ Status \`${statusId}\` dihapus.`);
      return;
    }

    /* --- default: kirim status --- */
    const text = args.filter((a) => !JID_RE.test(a)).join(" ").trim();

    let content = null;
    if (hasMedia) content = await buildStatusContent(m, text);
    if (!content) {
      if (!text) {
        await m.reply(
          `⚠️ Teks status kosong. Contoh: \`${m.prefix}swch Halo dunia\`\n` +
            `Atau reply media lalu: \`${m.prefix}swch <caption>\``,
        );
        return;
      }
      content = { text };
    }

    await m.react("⏳");
    const sendNewsletterStatus = makeNewsletterStatusSender(sock, SENDER_CONFIG);
    const sent = await sendNewsletterStatus(target, content);
    const serverId = sent?.newsletterStatusServerId;
    await m.reply(
      `✅ *Status channel terkirim!*\n` +
        `• Channel: ${target}\n` +
        `• ID: \`${sent?.key?.id}\`` +
        (serverId
          ? `\n• Server ID: \`${serverId}\``
          : `\n\nℹ️ Server ID belum terbaca (echo timeout) — pakai \`${m.prefix}swch list\` kalau mau react nanti.`),
    );
    await m.react("✅");
  } catch (err) {
    const msg = err?.message || String(err);
    await m.reply(`❌ *Gagal*\n\n${msg}`).catch(() => {});
    await m.react("❌").catch(() => {});
  }
}

export { pluginConfig as config, handler };
