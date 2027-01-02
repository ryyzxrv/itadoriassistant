import {
  findGroupListMatches,
  getGroupLists,
  normalizeGroupListKey,
  renderGroupListContents,
  renderGroupListNames,
} from "../../src/lib/features/group-lists.js"

const pluginConfig = {
  name: "grouplist",
  alias: ["listgrup", "grouplist-listgroup"],
  category: "group",
  description: "Tampilkan daftar list grup atau isi salah satu list",
  usage: ".grouplist [nama]",
  example: ".grouplist war m1",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
}

async function handler(m, { args, text, db }) {
  if (!m.isGroup) return m.reply("Fitur ini hanya tersedia di grup.")

  const lists = getGroupLists(db, m.chat)
  const query = normalizeGroupListKey(text || args?.join(" "))
  if (!query) return m.reply(renderGroupListNames(lists))

  const matches = findGroupListMatches(lists, query)
  if (!matches.length) return m.reply(`List *${query}* tidak ditemukan.`)

  return m.reply(renderGroupListContents(matches))
}

export { pluginConfig as config, handler }
