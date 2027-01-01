import {
  getGroupLists,
  normalizeGroupListKey,
  saveGroupLists,
  MAX_GROUP_LISTS,
  MAX_LIST_NAME_LENGTH,
  MAX_LIST_CONTENT_LENGTH,
} from "../../src/lib/features/group-lists.js"

const pluginConfig = {
  name: "addlist",
  alias: ["tambahlist", "newlist"],
  category: "group",
  description: "Tambah list jawaban otomatis untuk grup",
  usage: ".addlist <nama> | <isi> (atau reply pesan teks)",
  example: ".addlist war m1 | Jadwal war malam ini",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

async function handler(m, { args, text, prefix, db }) {
  if (!m.isGroup) return m.reply("Fitur ini hanya tersedia di grup.")
  if (!m.isAdmin && !m.isOwner) return m.reply("Hanya admin grup yang dapat mengelola list.")

  const input = String(text || args?.join(" ") || "").trim()
  const separator = input.indexOf("|")
  let name
  let content

  if (separator >= 0) {
    name = input.slice(0, separator)
    content = input.slice(separator + 1).trim()
  } else if (m.quoted) {
    name = input
    content = String(m.quoted.text || m.quoted.body || m.quoted.caption || "").trim()
  }

  name = normalizeGroupListKey(name)
  if (!name || !content) {
    return m.reply(
      `Format: \`${prefix}addlist <nama> | <isi>\`\n` +
      `Atau reply pesan teks dengan \`${prefix}addlist <nama>\`.`
    )
  }
  if (name.length > MAX_LIST_NAME_LENGTH) {
    return m.reply(`Nama list maksimal ${MAX_LIST_NAME_LENGTH} karakter.`)
  }
  if (["list", "constructor", "prototype", "__proto__"].includes(name)) {
    return m.reply("Nama tersebut tidak dapat digunakan sebagai nama list.")
  }
  if (content.length > MAX_LIST_CONTENT_LENGTH) {
    return m.reply(`Isi list maksimal ${MAX_LIST_CONTENT_LENGTH} karakter.`)
  }

  const lists = getGroupLists(db, m.chat)
  if (!lists[name] && Object.keys(lists).length >= MAX_GROUP_LISTS) {
    return m.reply(`Maksimal ${MAX_GROUP_LISTS} list per grup.`)
  }

  const now = new Date().toISOString()
  lists[name] = {
    name,
    content,
    createdBy: m.sender,
    createdAt: lists[name]?.createdAt || now,
    updatedAt: now,
  }
  await saveGroupLists(db, m.chat, lists)

  await m.react("✅")
  return m.reply(
    `List *${name}* berhasil disimpan.\n` +
    `Ketik \`.listwar on\` agar anggota dapat memanggilnya tanpa prefix.`
  )
}

export { pluginConfig as config, handler }
