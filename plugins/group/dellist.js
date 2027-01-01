import {
  getGroupLists,
  normalizeGroupListKey,
  renderGroupListNames,
  saveGroupLists,
} from "../../src/lib/features/group-lists.js"

const pluginConfig = {
  name: "dellist",
  alias: ["hapuslist", "removelist"],
  category: "group",
  description: "Hapus list jawaban otomatis dari grup",
  usage: ".dellist <nama>",
  example: ".dellist war m1",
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

  const name = normalizeGroupListKey(text || args?.join(" "))
  const lists = getGroupLists(db, m.chat)
  if (!name) return m.reply(renderGroupListNames(lists))
  if (!lists[name]) {
    return m.reply(`List *${name}* tidak ditemukan.\nGunakan \`${prefix}grouplist\` untuk melihat daftar.`)
  }

  delete lists[name]
  await saveGroupLists(db, m.chat, lists)
  await m.react("✅")
  return m.reply(`List *${name}* berhasil dihapus.`)
}

export { pluginConfig as config, handler }
