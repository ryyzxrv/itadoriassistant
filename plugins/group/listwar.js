const pluginConfig = {
  name: "listwar",
  alias: ["triggerlist", "autolist"],
  category: "group",
  description: "Aktifkan atau nonaktifkan trigger list grup",
  usage: ".listwar <on/off>",
  example: ".listwar on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
}

async function handler(m, { args, prefix, db }) {
  if (!m.isGroup) return m.reply("Fitur ini hanya tersedia di grup.")
  if (!m.isAdmin && !m.isOwner) return m.reply("Hanya admin grup yang dapat mengatur trigger list.")

  const action = String(args?.[0] || "").toLowerCase()
  const group = db.getGroup(m.chat) || {}

  if (!action) {
    const enabled = group.listWar === true
    const count = Object.keys(group.groupLists || {}).length
    return m.reply(
      `📋 *TRIGGER LIST GRUP*\n\n` +
      `Status: *${enabled ? "Aktif" : "Nonaktif"}*\n` +
      `Jumlah list: *${count}*\n\n` +
      `Gunakan \`${prefix}listwar on\` atau \`${prefix}listwar off\`.\n` +
      `Jika aktif, anggota dapat mengetik nama list tanpa prefix.`
    )
  }
  if (!["on", "off"].includes(action)) {
    return m.reply(`Gunakan \`${prefix}listwar on\` atau \`${prefix}listwar off\`.`)
  }

  const enabled = action === "on"
  db.setGroup(m.chat, { listWar: enabled })
  await db.save()
  await m.react(enabled ? "✅" : "❌")
  return m.reply(`Trigger list grup berhasil ${enabled ? "diaktifkan" : "dinonaktifkan"}.`)
}

export { pluginConfig as config, handler }
