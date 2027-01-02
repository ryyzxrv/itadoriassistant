// vlink.js
// Verifikasi Link — kirim & verifikasi magic link email via API am.noxxyrorr.biz.id
import axios from 'axios'

const BASE_URL = 'https://am.noxxyrorr.biz.id/api'
const DEFAULT_ORDER = 'Ikyy-Apis'   
const REQ_TIMEOUT = 45000

const pluginConfig = {
    name: 'vlink',
    alias: ['veriflink', 'verifylink', 'vlink-verifikasi'],
    category: 'tools',
    description: 'Kirim & verifikasi magic link email (API am.noxxyrorr.biz.id)',
    usage: '.vlink kirim <email>  ATAU  .vlink verif <email> | <cookie> | <magiclink> | <orderid>',
    example: '.vlink kirim gw@email.com',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 8,
    energi: 0,
    isEnabled: true
}

function hdr() {
    return {
        'Content-Type': 'application/json',
        'Origin': 'https://am.noxxyrorr.biz.id',
        'Referer': 'https://am.noxxyrorr.biz.id/'
    }
}

async function post(path, body) {
    try {
        const res = await axios.post(`${BASE_URL}${path}`, body, {
            headers: hdr(),
            timeout: REQ_TIMEOUT,
            validateStatus: () => true
        })
        return { status: res.status, data: res.data }
    } catch (e) {
        return { status: 0, data: null, err: e.message || String(e) }
    }
}

function fmt(data) {
    try {
        const s = typeof data === 'string' ? data : JSON.stringify(data, null, 2)
        return s.slice(0, 1500) + (s.length > 1500 ? '\n...(dipotong)' : '')
    } catch {
        return String(data).slice(0, 500)
    }
}

const HELP =
    `*Verifikasi Link (magic link email)*\n\n` +
    `1️⃣ Kirim link ke email kamu, sayang:\n` +
    `${'{p}{c}'} kirim email@lu.com\n\n` +
    `2️⃣ Verifikasi — cookie dari step 1, magic link dari email:\n` +
    `${'{p}{c}'} verif email@lu.com | cookie-lu | https://link-dari-email | ORDERID\n\n` +
    `_Tips: Pastikan link dari email belum pernah diklik sebelumnya ya!_`

function help(m) {
    return m.reply(HELP.replace(/\{p\}/g, m.prefix).replace(/\{c\}/g, m.command))
}

async function handler(m, { sock }) {
    const text = (m.text || '').trim() || (Array.isArray(m.args) ? m.args.join(' ').trim() : '')
    let parts = text.split(/\s+/).filter(Boolean)

    if (parts.length && m.prefix && parts[0].startsWith(m.prefix)) parts = parts.slice(1)

    const sub = (parts.shift() || '').toLowerCase()
    const rest = parts.join(' ').trim()

    if (!sub) return help(m)

    // ===== STEP 1: kirim link ke email =====
    if (sub === 'kirim' || sub === 'send') {
        const email = rest.trim()
        if (!email || !email.includes('@')) {
            return m.reply(`❌ Masukin email yang bener ya, sayang~\nContoh: ${m.prefix + m.command} kirim email@lu.com`)
        }

        await m.react?.('🕐')
        const r = await post('/send-link', { email })

        if (r.err) {
            await m.react?.('❌')
            return m.reply(`❌ Gagal nyambung ke server:\n${r.err}`)
        }
        if (r.status >= 400) {
            await m.react?.('❌')
            return m.reply(`❌ Gagal (HTTP ${r.status}):\n${fmt(r.data)}`)
        }

        await m.react?.('✅')
        return m.reply(
            `✅ *Permintaan kirim link berhasil, Sayang!*\n\n` +
            `📩 Email : ${email}\n` +
            `👉 Salin cookie dari response di bawah, lalu buka email kamu untuk ambil magic link terbaru ya:\n\n` +
            `Response:\n${'```'}json\n${fmt(r.data)}\n${'```'}`
        )
    }

    // ===== STEP 2: verifikasi =====
    if (sub === 'verif' || sub === 'verify' || sub === 'verifikasi') {
        const seg = rest.split('|').map((s) => s.trim())
        while (seg.length && seg[seg.length - 1] === '') seg.pop()

        if (seg.length < 3 || !seg[0] || !seg[1] || !seg[2]) {
            return m.reply(
                `❌ Formatnya kurang lengkap, Sayang~\n\n` +
                `${m.prefix + m.command} verif email@lu.com | cookie-dari-step1 | https://magic-link-dari-email | ORDERID`
            )
        }

        const email = seg[0]
        const cookie = seg[1]
        const magicLink = seg[2]
        const orderId = seg[3] || DEFAULT_ORDER

        await m.react?.('🕐')
        const r = await post('/verify-link', {
            email,
            cookie,
            magicLink,
            customOrderId: orderId
        })

        if (r.err) {
            await m.react?.('❌')
            return m.reply(`❌ Gagal nyambung ke server:\n${r.err}`)
        }
        
        // Menangani pesan error spesifik dari API dengan lembut
        if (r.status >= 400 || (r.data && r.data.success === false)) {
            await m.react?.('❌')
            let errorMsg = r.data?.message || fmt(r.data)
            return m.reply(
                `❌ *Verifikasi Gagal, Sayang~*\n\n` +
                `> Alasan: ${errorMsg}\n\n` +
                `_Coba ulangi dari Step 1 ya, pastikan link emailnya masih fresh dan belum pernah diklik!_`
            )
        }

        await m.react?.('✅')
        return m.reply(
            `🎉 *Yeay, Verifikasi Berhasil, Sayang!* \n\n` +
            `📩 Email : ${email}\n` +
            `🧾 Order ID : ${orderId}\n\n` +
            `Response:\n${'```'}json\n${fmt(r.data)}\n${'```'}`
        )
    }

    return help(m)
}

export { pluginConfig as config, handler }