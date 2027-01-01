const pluginConfig = {
    name: "cleanslash",
    alias: ["cleanjs", "nocmt", "rmcomment"],
    category: "tools",
    description: "Hapus komentar dari kode JavaScript",
    usage: ".cleanslash (reply teks/file JS)",
    example: ".cleanslash",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

function stripJavaScriptComments(code) {
    let out = ''
    let i = 0
    let inRegex = true

    const whitespace = (char) => /\s/.test(char)
    const regexAllowed = () => {
        let j = out.length - 1
        while (j >= 0 && whitespace(out[j])) j--
        if (j < 0) return true
        const before = out[j]
        return /[({[=,:;!&|?+\-*%^~<>]/.test(before)
    }

    while (i < code.length) {
        const char = code[i]
        const next = code[i + 1]

        if (char === '"' || char === "'" || char === '`') {
            const quote = char
            out += char
            i++
            while (i < code.length) {
                const current = code[i]
                if (current === '\\') {
                    out += current
                    i++
                    if (i < code.length) out += code[i++]
                    continue
                }
                out += current
                i++
                if (current === quote) break
            }
            inRegex = false
            continue
        }

        if (char === '/' && next === '*') {
            i += 2
            while (i < code.length) {
                if (code[i] === '*' && code[i + 1] === '/') {
                    i += 2
                    break
                }
                if (code[i] === '\n') out += '\n'
                i++
            }
            inRegex = true
            continue
        }

        if (char === '/' && next === '/') {
            i += 2
            while (i < code.length && code[i] !== '\n') i++
            if (code[i] === '\n') {
                out += '\n'
                i++
            }
            inRegex = true
            continue
        }

        if (char === '/' && inRegex && regexAllowed()) {
            out += char
            i++
            let inClass = false
            while (i < code.length) {
                const current = code[i]
                if (current === '\\') {
                    out += current
                    i++
                    if (i < code.length) out += code[i++]
                    continue
                }
                if (current === '[') inClass = true
                if (current === ']') inClass = false
                out += current
                i++
                if (current === '/' && !inClass) {
                    while (i < code.length && /[a-z]/i.test(code[i])) out += code[i++]
                    break
                }
                if (current === '\n') break
            }
            inRegex = false
            continue
        }

        out += char
        if (!whitespace(char)) {
            inRegex = /[({[=,:;!&|?+\-*%^~<>]/.test(char)
        }
        i++
    }

    return out
        .split('\n')
        .map((line) => line.trimEnd())
        .filter((line, index, lines) => !(line === '' && lines[index - 1] === ''))
        .join('\n')
        .trim()
}

async function handler(m, { text, args, usedPrefix, command, sock, conn }) {
    const client = conn || sock
    let input = String(text || (args || []).join(' ') || '').trim()

    if (!input && m.quoted) {
        input = String(m.quoted.body || m.quoted.text || m.quoted.caption || '').trim()
        if (!input && typeof m.quoted.download === 'function') {
            try {
                const mime = m.quoted.mimetype || m.quoted.msg?.mimetype || ''
                if (/^(text\/|application\/javascript|application\/x-javascript)/i.test(mime) || /\.js$/i.test(m.quoted.fileName || '')) {
                    let buffer
                    try {
                        buffer = await m.quoted.download()
                    } catch (error) {
                        return m.reply(`❌ Gagal mengunduh file JavaScript: ${error.message || error}`)
                    }
                    input = Buffer.isBuffer(buffer) ? buffer.toString('utf8') : ''
                }
            } catch {}
        }
    }

    if (!input) {
        return m.reply(
            `Masukkan kode atau reply teks/file JavaScript.\nContoh: ${usedPrefix || '.'}${command || 'cleanslash'}`
        )
    }

    await m.react('⏳')
    try {
        const cleaned = stripJavaScriptComments(input)
        if (!cleaned) throw new Error('Tidak ada kode tersisa setelah komentar dihapus')

        if (cleaned.length > 3000) {
            await client.sendMessage(m.chat, {
                document: Buffer.from(cleaned, 'utf8'),
                mimetype: 'application/javascript',
                fileName: 'cleanslash.js',
                caption: '✅ Komentar JavaScript berhasil dihapus'
            }, { quoted: m })
        } else {
            await m.reply(`\`\`\`javascript\n${cleaned}\n\`\`\``)
        }
        await m.react('✅')
    } catch (error) {
        await m.react('❌')
        return m.reply(`❌ Gagal membersihkan komentar:\n> ${error.message || error}`)
    }
}

export { pluginConfig as config, handler }
