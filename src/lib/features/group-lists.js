const MAX_GROUP_LISTS = 50
const MAX_LIST_NAME_LENGTH = 40
const MAX_LIST_CONTENT_LENGTH = 2500
const MAX_TRIGGER_LENGTH = 40
const MAX_TRIGGER_REPLY_LENGTH = 5000
const TRIGGER_COOLDOWN_MS = 5000
const triggerCooldowns = new Map()

export function normalizeGroupListKey(value) {
  return String(value || "").toLowerCase().replace(/\s+/g, " ").trim()
}

export function getGroupLists(db, chat) {
  const lists = db.getGroup(chat)?.groupLists
  if (!lists || typeof lists !== "object" || Array.isArray(lists)) return {}
  return Object.fromEntries(
    Object.entries(lists).filter(([, entry]) =>
      entry && typeof entry.content === "string" && typeof entry.name === "string"
    )
  )
}

export async function saveGroupLists(db, chat, lists) {
  db.setGroup(chat, { groupLists: lists })
  await db.save()
}

export function findGroupListMatches(lists, value) {
  const key = normalizeGroupListKey(value)
  if (!key || key.length > MAX_TRIGGER_LENGTH) return []
  if (lists[key]) return [lists[key]]

  const byFirstWord = Object.values(lists).filter(
    (entry) => normalizeGroupListKey(entry.name).split(" ")[0] === key
  )
  if (byFirstWord.length) return byFirstWord
  if (key === "war") return Object.values(lists)
  return []
}

export function renderGroupListNames(lists) {
  const names = Object.keys(lists)
  if (!names.length) {
    return `Belum ada list di grup ini.\nAdmin dapat membuatnya dengan \`.addreply <nama> | <isi>\`.`
  }

  return (
    `📋 *DAFTAR LIST GRUP*\n\n` +
    names.map((name) => `• ${name}`).join("\n") +
    `\n\nKetik \`.grouplist <nama>\` untuk melihat isi.`
  )
}

export function renderGroupListContents(entries) {
  const response = entries.map((entry) => entry.content).join("\n\n")
  return response.length > MAX_TRIGGER_REPLY_LENGTH
    ? `${response.slice(0, MAX_TRIGGER_REPLY_LENGTH)}\n\n_(Balasan dipotong karena terlalu panjang.)_`
    : response
}

function isOnCooldown(chat, body) {
  const key = `${chat}|${normalizeGroupListKey(body)}`
  const now = Date.now()
  const last = triggerCooldowns.get(key) || 0
  if (now - last < TRIGGER_COOLDOWN_MS) return true

  triggerCooldowns.set(key, now)
  if (triggerCooldowns.size > 500) {
    triggerCooldowns.delete(triggerCooldowns.keys().next().value)
  }
  return false
}

export async function handleGroupListTrigger(m, db) {
  if (!m.isGroup || m.fromMe || m.isCommand || !m.body) return false

  const group = db.getGroup(m.chat) || {}
  if (group.listWar !== true) return false

  const text = normalizeGroupListKey(m.body)
  if (!text || text.length > MAX_TRIGGER_LENGTH) return false
  const lists = getGroupLists(db, m.chat)

  if (text === "list") {
    if (isOnCooldown(m.chat, text)) return true
    await m.reply(renderGroupListNames(lists))
    return true
  }

  const matches = findGroupListMatches(lists, text)
  if (!matches.length) return false
  if (isOnCooldown(m.chat, text)) return true

  await m.reply(renderGroupListContents(matches))
  return true
}

export {
  MAX_GROUP_LISTS,
  MAX_LIST_NAME_LENGTH,
  MAX_LIST_CONTENT_LENGTH,
}
