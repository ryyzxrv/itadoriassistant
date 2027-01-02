/*
 * Reaction Channel
 * Saluran Code: https://whatsapp.com/channel/0029VbC9ECDI7BeCUG0owP14
 * Share By : PADILL
 * Formatted by : Itadori AI
 */

import axios from 'axios'

const pluginConfig = {
    name: 'react',
    alias: ['rc', 'react-reactch'],
    category: 'tools',
    description: 'Mengirim reaction otomatis ke WhatsApp Channel',
    usage: '.react <link> <emoji>',
    example: '.react https://whatsapp.com/channel/xxx/123 😂,😭,😆,❤️',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 2,
    isEnabled: true
}

async function handler(m, { text, sock }) {
    try {
        if (!text) return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> .react <link> <emoji>

Contoh:
> .react https://whatsapp.com/channel/xxx/123 😂,😭,😆,❤️

⚠️ Maksimal 4 emoji`
        )

        const match = text.match(
            /(https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[^\s]+)\s*(.*)/i
        )

        if (!match) return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> ❌ Link WhatsApp Channel tidak valid.`
        )

        const url = match[1]
        const emojiInput = match[2]?.trim()

        if (!emojiInput) return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> Masukkan emoji reaction.

Contoh:
> .react ${url} 😂,😭,😆,❤️`
        )

        const emojis = [
            ...new Set(
                emojiInput
                    .split(',')
                    .map(x => x.trim())
                    .filter(Boolean)
            )
        ]

        if (emojis.length > 4) {
            return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> ❌ Maksimal 4 emoji.

Emoji:
${emojis.join(' ')}`
            )
        }

        await m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> 🎯 Target : ${url}
> 😀 React  : ${emojis.join(' ')}
> ⚙️ Status : RUN

_Sedang mengirim reaction..._`
        )

        const { data } = await axios.post(
            'https://keyyss-react.web.id/api/react',
            {
                url,
                emojis: emojis.join(',')
            },
            {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 30000
            }
        )

        console.log(
            '[CHANNEL REACT]',
            JSON.stringify(data, null, 2)
        )

        return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> 🎯 Target : ${url}
> 😀 React  : ${emojis.join(' ')}
> ⚙️ Status : SUCCESS

> Reaction berhasil dikirim ✓`
        )

    } catch (err) {

        console.error(
            '[CHANNEL REACT ERROR]',
            err?.response?.data || err
        )

        return m.reply(
`乂 𝐂𝐇𝐀𝐍𝐍𝐄𝐋 𝐑𝐄𝐀𝐂𝐓

> ❌ Status : FAILED
> ${err?.response?.data?.message ||
   err?.response?.data?.error ||
   err.message}`
        )
    }
}

export { pluginConfig as config, handler }