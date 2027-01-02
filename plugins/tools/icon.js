/**
 * RFWeb2APK Builder & Converter
 * Creator: IzzXd
 * Base: https://rfweb2apk.rfdevv.com
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */

/* ─────────────────────────────────────────────────────────────────────
 * PORT PLUGIN (getodeluxe) — inti scraper IzzXd gak diubah, cuma:
 *   • CJS -> ESM (require -> import, __filename/__dirname dari import.meta)
 *   • "form-data" diganti multipart builder manual (gak butuh dependency)
 *   • wrapper command: .web2apk | .web2toapk | .w2apk | .buildapk
 *     - .web2apk <nama>|<package>|<url>   (build APK, reply image = icon)
 *     - .web2apk scrape <url>             (ambil HTML via server)
 *     - .web2apk history                  (riwayat build, owner)
 *     - .web2apk register                 (paksa akun baru, owner)
 *   • token cache: .rfweb2apk_token.json di samping file ini
 * ───────────────────────────────────────────────────────────────────── */

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import axios from 'axios'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ _k[i % _k.length];
    return out.toString('utf8');
}

function _hd() {
    try {
        const src = fs.readFileSync(__filename, 'utf8');
        const m = src.match(/^\s*\/\*\*[\s\S]*?\*\//);
        if (!m) return '';
        const keys = ['Creator:', 'Saluran:', 'Note:'];
        const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
        const pick = keys.map(k => lines.find(l => l.startsWith(k)));
        if (pick.some(x => !x)) return '';
        return crypto.createHash('sha256').update(pick.join('')).digest('hex');
    } catch (_) {
        return '';
    }
}

function _ck() {
    const h = _hd();
    if (!h || h !== _ld()) throw new Error('ctx invalid');
}

const CREATOR = 'IzzXd';
const SALURAN = 'https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325';
const BASE_URL = 'https://rfweb2apk.rfdevv.com';
const TOKEN_CACHE_FILE = path.join(__dirname, '.rfweb2apk_token.json');

const MAX_SEND_MB = Math.max(5, Number(process.env.WEB2APK_MAX_SEND_MB || 60))
const BUILD_TIMEOUT_MS = Math.max(30000, Number(process.env.WEB2APK_BUILD_TIMEOUT_MS || 120000))

function formatSuccess(data, startTime) {
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: `${Date.now() - startTime}ms`,
        status: true,
        ...data
    };
}

function formatError(err, startTime) {
    let msg = err && err.message ? err.message : String(err);
    if (err && err.response && err.response.data) {
        const d = err.response.data;
        if (typeof d === 'string') {
            msg = d;
        } else if (d.error) {
            msg = d.error;
        } else if (d.message) {
            msg = d.message;
        }
    }
    return {
        Creator: CREATOR,
        Saluran: SALURAN,
        time: `${Date.now() - startTime}ms`,
        status: false,
        error: msg
    };
}

function loadCachedToken() {
    try {
        if (fs.existsSync(TOKEN_CACHE_FILE)) {
            const data = JSON.parse(fs.readFileSync(TOKEN_CACHE_FILE, 'utf8'));
            if (data && data.token) return data.token;
        }
    } catch (_) {}
    return null;
}

function saveCachedToken(token, user = {}) {
    try {
        fs.writeFileSync(TOKEN_CACHE_FILE, JSON.stringify({ token, user, savedAt: Date.now() }, null, 2));
    } catch (_) {}
}

/* multipart builder manual — pengganti package "form-data" (gak ada di sc) */
function buildMultipart(fields, files = []) {
    const boundary = '----rfweb2apk' + crypto.randomBytes(12).toString('hex');
    const parts = [];
    for (const [k, v] of Object.entries(fields)) {
        parts.push(Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${String(v)}\r\n`
        ));
    }
    for (const f of files) {
        parts.push(Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"; filename="${f.filename}"\r\n` +
            `Content-Type: ${f.contentType || 'application/octet-stream'}\r\n\r\n`
        ));
        parts.push(Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data));
        parts.push(Buffer.from('\r\n'));
    }
    parts.push(Buffer.from(`--${boundary}--\r\n`));
    return {
        body: Buffer.concat(parts),
        contentType: `multipart/form-data; boundary=${boundary}`,
    };
}

async function autoRegister() {
    _ck();
    const domainsRes = await axios.get('https://api.mail.tm/domains');
    const domainList = domainsRes.data && domainsRes.data['hydra:member'];
    if (!domainList || !domainList.length) throw new Error('Gagal mendapatkan domain temp-mail.');
    const domain = domainList[0].domain;

    const rnd = crypto.randomBytes(4).toString('hex');
    const email = `rf_${rnd}@${domain}`;
    const password = `Pass_${rnd}!123`;
    const username = `rf_${rnd}`;

    await axios.post('https://api.mail.tm/accounts', { address: email, password });
    const authRes = await axios.post('https://api.mail.tm/token', { address: email, password });
    const mailToken = authRes.data.token;

    await axios.post(`${BASE_URL}/api/auth/register`, {
        email,
        username,
        password,
        phone: '08123456789'
    }, {
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }
    });

    let otp = null;
    for (let i = 0; i < 15; i++) {
        await new Promise(r => setTimeout(r, 2500));
        const listRes = await axios.get('https://api.mail.tm/messages', {
            headers: { 'Authorization': `Bearer ${mailToken}` }
        });
        const members = listRes.data && listRes.data['hydra:member'];
        if (members && members.length > 0) {
            const msgId = members[0].id;
            const detailRes = await axios.get(`https://api.mail.tm/messages/${msgId}`, {
                headers: { 'Authorization': `Bearer ${mailToken}` }
            });
            const text = (detailRes.data && (detailRes.data.text || detailRes.data.intro)) || '';
            const match = text.match(/\b\d{6}\b/);
            if (match) {
                otp = match[0];
                break;
            }
        }
    }

    if (!otp) throw new Error('Kode verifikasi OTP email tidak diterima tepat waktu.');

    const verifyRes = await axios.post(`${BASE_URL}/api/auth/verify-register`, {
        email,
        code: otp
    }, {
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }
    });

    if (verifyRes.data && verifyRes.data.token) {
        saveCachedToken(verifyRes.data.token, verifyRes.data.user);
        return verifyRes.data.token;
    }
    throw new Error('Verifikasi registrasi gagal.');
}

async function getOrRefreshToken(forceNew = false) {
    if (!forceNew) {
        const cached = loadCachedToken();
        if (cached) return cached;
    }
    return await autoRegister();
}

async function build(appName, packageName, targetUrl, options = {}) {
    _ck();
    const startTime = Date.now();

    try {
        const cleanName = String(appName || '').trim();
        const cleanPkg = String(packageName || '').trim();
        const cleanUrl = String(targetUrl || '').trim();

        if (!cleanName) throw new Error('Nama aplikasi (appName) wajib diisi.');
        if (!cleanPkg) throw new Error('Package name (packageName) wajib diisi.');
        if (!cleanUrl) throw new Error('URL website target wajib diisi.');

        let token = options.token || loadCachedToken();
        if (!token) {
            token = await getOrRefreshToken();
        }

        const executeBuild = async (authToken) => {
            const files = [];
            const iconPath = options.icon && fs.existsSync(options.icon) ? options.icon : null;
            if (iconPath) {
                files.push({
                    name: 'icon',
                    filename: path.basename(iconPath),
                    contentType: guessMime(iconPath),
                    data: fs.readFileSync(iconPath),
                });
            } else if (options.iconBuffer) {
                files.push({
                    name: 'icon',
                    filename: options.iconFilename || 'icon.png',
                    contentType: options.iconMime || 'image/png',
                    data: options.iconBuffer,
                });
            }
            const mp = buildMultipart({
                appName: cleanName,
                packageName: cleanPkg,
                versionName: options.versionName || '1.0',
                versionCode: String(options.versionCode || 1),
                outputFormat: options.outputFormat || 'apk',
                url: cleanUrl,
                splashType: options.splashType || 'default',
                orientation: options.orientation || 'auto',
            }, files);

            const headers = {
                'Content-Type': mp.contentType,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            };
            if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

            try {
                const res = await axios.post(`${BASE_URL}/api/apk/build`, mp.body, {
                    headers,
                    timeout: options.timeout || BUILD_TIMEOUT_MS,
                    maxBodyLength: Infinity,
                    maxContentLength: Infinity,
                });
                return res.data;
            } catch (err) {
                if (err.code === 'ECONNABORTED' || (err.message && err.message.includes('timeout'))) {
                    await new Promise(r => setTimeout(r, 4000));
                    const history = await getHistory(authToken);
                    if (history && history.status && Array.isArray(history.history)) {
                        const matched = history.history.find(h => h.appName === cleanName || h.packageName === cleanPkg);
                        if (matched) {
                            return {
                                success: true,
                                fileName: matched.fileName,
                                size: matched.fileSize,
                                downloadUrl: matched.downloadUrl,
                                buildId: matched.id,
                                message: 'APK berhasil dibuild'
                            };
                        }
                    }
                }
                throw err;
            }
        };

        let resultData;
        try {
            resultData = await executeBuild(token);
        } catch (err) {
            const errRes = err.response && err.response.data;
            if (errRes && (errRes.code === 'LIMIT_REACHED' || (errRes.error && errRes.error.includes('Guest')))) {
                token = await getOrRefreshToken(true);
                resultData = await executeBuild(token);
            } else {
                throw err;
            }
        }

        if (resultData && resultData.success) {
            const directDl = resultData.downloadUrl.startsWith('http')
                ? resultData.downloadUrl
                : `${BASE_URL}${resultData.downloadUrl}`;
            const sizeMb = (resultData.size / (1024 * 1024)).toFixed(2);

            return formatSuccess({
                message: resultData.message || 'APK berhasil dibuild.',
                appName: cleanName,
                packageName: cleanPkg,
                targetUrl: cleanUrl,
                fileName: resultData.fileName,
                fileSize: resultData.size,
                fileSizeFormatted: `${sizeMb} MB`,
                downloadUrl: directDl,
                buildId: resultData.buildId || null
            }, startTime);
        }

        throw new Error((resultData && (resultData.error || resultData.message)) || 'Gagal membuat APK.');
    } catch (err) {
        return formatError(err, startTime);
    }
}

function guessMime(p) {
    const e = path.extname(p).toLowerCase();
    if (e === '.png') return 'image/png';
    if (e === '.jpg' || e === '.jpeg') return 'image/jpeg';
    if (e === '.webp') return 'image/webp';
    return 'application/octet-stream';
}

async function scrapeHtml(url) {
    _ck();
    const startTime = Date.now();
    try {
        const cleanUrl = String(url || '').trim();
        if (!cleanUrl) throw new Error('URL target wajib diisi.');

        const res = await axios.post(`${BASE_URL}/api/scrape-html`, { url: cleanUrl }, {
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0'
            },
            timeout: 25000
        });

        if (res.data && res.data.success) {
            return formatSuccess({
                url: cleanUrl,
                html: res.data.html
            }, startTime);
        }
        throw new Error((res.data && res.data.error) || 'Gagal mengambil HTML dari URL.');
    } catch (err) {
        return formatError(err, startTime);
    }
}

async function getHistory(customToken = null) {
    _ck();
    const startTime = Date.now();
    try {
        const token = customToken || loadCachedToken();
        if (!token) throw new Error('Token tidak ditemukan. Silakan jalankan build terlebih dahulu.');

        const res = await axios.get(`${BASE_URL}/api/apk/history`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'User-Agent': 'Mozilla/5.0'
            },
            timeout: 15000
        });

        if (res.data && res.data.success) {
            const items = (res.data.history || []).map(h => ({
                ...h,
                downloadUrl: h.downloadUrl.startsWith('http') ? h.downloadUrl : `${BASE_URL}${h.downloadUrl}`
            }));
            return formatSuccess({ history: items }, startTime);
        }
        throw new Error((res.data && res.data.error) || 'Gagal mengambil riwayat build.');
    } catch (err) {
        return formatError(err, startTime);
    }
}

/* ───────────────────────── plugin wrapper (getodeluxe) ───────────────────────── */

const PKG_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*){1,3}$/;

function parseBuildArgs(text) {
    const raw = String(text || '').trim();
    if (!raw) return { ok: false, error: 'kosong' };
    const t = raw.replace(/^build\s+/i, '');

    let name, pkg, url;
    if (t.includes('|')) {
        const parts = t.split('|').map((s) => s.trim()).filter(Boolean);
        if (parts.length < 3) return { ok: false, error: 'format pipe' };
        [name, pkg, url] = parts;
    } else {
        const parts = t.split(/\s+/);
        if (parts.length < 3) return { ok: false, error: 'format spasi' };
        url = parts[parts.length - 1];
        pkg = parts[parts.length - 2];
        name = parts.slice(0, parts.length - 2).join(' ');
    }

    name = String(name || '').trim();
    pkg = String(pkg || '').trim();
    url = String(url || '').trim();

    if (!name) return { ok: false, error: 'nama kosong' };
    if (name.length > 30) return { ok: false, error: 'nama kepanjangan (maks 30)' };
    if (!PKG_RE.test(pkg)) return { ok: false, error: 'package gak valid' };
    if (!/^https?:\/\/\S+\.\S+/i.test(url)) return { ok: false, error: 'url gak valid' };

    return { ok: true, appName: name, packageName: pkg, targetUrl: url };
}

function fmtUptime(ms) {
    const s = Math.round(ms / 1000);
    if (s >= 60) return `${Math.floor(s / 60)}m ${s % 60}d`;
    return `${s} detik`;
}

const pluginConfig = {
    name: "web2apk",
    alias: ["icon-webtoapk", "w2apk", "buildapk", "apkweb"],
    category: "tools",
    description: "Ubah website jadi aplikasi Android (APK) via RFWeb2APK",
    usage: ".web2apk <nama>|<package>|<url>",
    example: ".web2apk TokoKu|com.tokoku.app|https://tokoku.com",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    limit: 1,
    isEnabled: true,
};

const CREDIT = `> ᴄʀᴇᴀᴛᴏʀ: *${CREATOR}* — ʀꜰᴡᴇʙ2ᴀᴘᴋ\n> ꜱᴀʟᴜʀᴀɴ: ${SALURAN}`;

async function handler(m, { sock }) {
    const prefix = m.prefix || '.';
    const command = m.command || 'web2apk';
    const text = (m.text || '').trim();

    const sendDoc = async (buf, fileName, mimetype, caption) => {
        if (typeof m.replyDocument === 'function') {
            return m.replyDocument(buf, fileName, mimetype, { caption });
        }
        return sock.sendMessage(m.chat, {
            document: buf, fileName, mimetype, caption,
        }, { quoted: m });
    };

    if (!text) {
        return m.reply(
            `*ᴡᴇʙ 2 ᴀᴘᴋ* — ᴜʙᴀʜ ᴡᴇʙꜱɪᴛᴇ ᴊᴀᴅɪ ᴀᴘᴋ\n\n` +
            `📌 *Cara pakai:*\n` +
            `• ${prefix + command} Nama|com.nama.app|https://website.com\n` +
            `• Reply foto + command itu = foto jadi icon APK\n\n` +
            `📌 *Sub perintah:*\n` +
            `• ${prefix + command} scrape <url> — ambil HTML website\n` +
            `• ${prefix + command} history — riwayat build (owner)\n` +
            `• ${prefix + command} register — buat akun baru (owner)\n\n` +
            `📌 *Contoh:*\n` +
            `${prefix + command} TokoKu|com.tokoku.app|https://tokoku.com\n\n` +
            `⏳ Build butuh 1-2 menit, bot bakal kirim file APK-nya.\n` +
            `👤 Akun build dibuat otomatis (temp-mail) & di-cache.\n${CREDIT}`
        );
    }

    const lower = text.toLowerCase();

    if (lower === 'help' || lower === 'menu') {
        return handler({ ...m, text: '' }, { sock });
    }

    if (lower === 'register') {
        if (!m.isOwner) return m.reply('❌ Khusus owner.');
        if (m.react) await m.react('🕒');
        try {
            const token = await autoRegister();
            if (m.react) await m.react('✅');
            return m.reply(
                `✅ *ᴀᴋᴜɴ ʙᴀʀᴜ ꜱᴜᴋꜱᴇꜱ*\n\n` +
                `Token baru tersimpan di cache, siap buat build berikutnya.\n${CREDIT}`
            );
        } catch (e) {
            if (m.react) await m.react('❌');
            return m.reply(`❌ *Register gagal*\n\n> ${e.message}\n${CREDIT}`);
        }
    }

    if (lower === 'history') {
        if (!m.isOwner) return m.reply('❌ Khusus owner.');
        if (m.react) await m.react('🕒');
        try {
            const res = await getHistory();
            if (!res.status) throw new Error(res.error);
            const items = res.history || [];
            if (!items.length) {
                if (m.react) await m.react('✅');
                return m.reply(`📭 *ʀɪᴡᴀʏᴀᴛ ᴋᴏꜱᴏɴɢ*\n\nBelum ada build APK sama sekali.\n${CREDIT}`);
            }
            const lines = items.slice(0, 10).map((h, i) =>
                `${i + 1}. *${h.appName}* (${h.packageName})\n   📦 ${h.fileName} — ${((h.fileSize || 0) / (1024 * 1024)).toFixed(2)} MB\n   🔗 ${h.downloadUrl}`
            );
            if (m.react) await m.react('✅');
            return m.reply(
                `📜 *ʀɪᴡᴀʏᴀᴛ ʙᴜɪʟᴅ* (${items.length} total, 10 teratas)\n\n` +
                `${lines.join('\n\n')}\n\n${CREDIT}`
            );
        } catch (e) {
            if (m.react) await m.react('❌');
            return m.reply(`❌ *History gagal*\n\n> ${e.message}\n${CREDIT}`);
        }
    }

    if (lower.startsWith('scrape ')) {
        const url = text.slice(7).trim();
        if (!/^https?:\/\/\S+\.\S+/i.test(url)) {
            return m.reply(`📌 Contoh: *${prefix + command} scrape https://example.com*`);
        }
        if (m.react) await m.react('🕒');
        try {
            const res = await scrapeHtml(url);
            if (!res.status) throw new Error(res.error);
            const html = String(res.html || '');
            if (!html) throw new Error('HTML kosong dari server.');
            const host = (() => { try { return new URL(url).hostname.replace(/[^\w.-]/g, '') } catch { return 'site' } })();
            const fileName = `scrape_${host}_${Date.now()}.html`;
            if (m.react) await m.react('✅');
            return sendDoc(Buffer.from(html, 'utf8'), fileName, 'text/html',
                `🕷️ *ꜱᴄʀᴀᴘᴇ ʜᴛᴍʟ ꜱᴜᴋꜱᴇꜱ*\n\n🌐 ${url}\n📄 ${(html.length / 1024).toFixed(1)} KB\n\n${CREDIT}`);
        } catch (e) {
            if (m.react) await m.react('❌');
            return m.reply(`❌ *Scrape gagal*\n\n> ${e.message}\n${CREDIT}`);
        }
    }

    /* default: build APK */
    const parsed = parseBuildArgs(text);
    if (!parsed.ok) {
        return m.reply(
            `⚠️ *Format salah!*\n\n` +
            `📌 Pakai: ${prefix + command} Nama|com.nama.app|https://website.com\n` +
            `📌 Atau: ${prefix + command} Nama com.nama.app https://website.com\n\n` +
            `• Nama: nama tampilan app (maks 30 huruf)\n` +
            `• Package: minimal 2 bagian, contoh com.tokoku.app\n` +
            `• URL: harus diawali https://\n\n` +
            `💡 Reply foto bareng command = jadi icon APK.\n${CREDIT}`
        );
    }

    if (m.react) await m.react('🕒');

    const startedAt = Date.now();
    let iconBuffer = null, iconMime = null, iconFile = null;
    try {
        const q = m.quoted;
        const qmsg = q && (q.imageMessage || (q.msg && (q.msg.imageMessage || q.msg.documentMessage)) || null);
        const qmime = (q && (q.mimetype || (qmsg && qmsg.mimetype))) || '';
        if (q && qmsg && String(qmime).startsWith('image/') && typeof q.download === 'function') {
            iconBuffer = await q.download();
            iconMime = String(qmime).split(';')[0];
            iconFile = iconMime === 'image/jpeg' ? 'icon.jpg' : iconMime === 'image/webp' ? 'icon.webp' : 'icon.png';
        }
    } catch (_) { iconBuffer = null }

    try {
        const res = await build(parsed.appName, parsed.packageName, parsed.targetUrl,
            iconBuffer ? { iconBuffer, iconFilename: iconFile, iconMime } : {});
        if (!res.status) throw new Error(res.error);

        /* download APK (kalau kegedean / gagal -> kirim link aja) */
        const capBytes = MAX_SEND_MB * 1024 * 1024;
        let apkBuf = null;
        try {
            const dl = await axios.get(res.downloadUrl, {
                responseType: 'arraybuffer',
                timeout: 180000,
                maxContentLength: Infinity,
                headers: { 'User-Agent': 'Mozilla/5.0' },
            });
            const size = dl.data ? dl.data.byteLength || dl.data.length : 0;
            if (size > 1024 && size <= capBytes) apkBuf = Buffer.from(dl.data);
        } catch (_) { apkBuf = null }

        const caption =
            `✅ *ᴀᴘᴋ ꜱᴜᴋꜱᴇꜱ ᴅɪʙᴜɪʟᴅ*\n\n` +
            `📱 *Nama:* ${res.appName}\n` +
            `📦 *Package:* ${res.packageName}\n` +
            `🌐 *Website:* ${res.targetUrl}\n` +
            `💾 *Ukuran:* ${res.fileSizeFormatted}\n` +
            `⏱️ *Waktu build:* ${fmtUptime(Date.now() - startedAt)}\n` +
            (apkBuf ? `📎 *File:* ${res.fileName}\n` : `🔗 *Download:* ${res.downloadUrl}\n`) +
            `${iconBuffer ? `🖼️ *Icon:* dari foto yang lu reply\n` : ''}` +
            `\n${CREDIT}`;

        if (m.react) await m.react('✅');
        if (apkBuf) {
            return sendDoc(apkBuf, res.fileName || `${res.appName}_rfweb2apk.apk`,
                'application/vnd.android.package-archive', caption);
        }
        return m.reply(caption);
    } catch (e) {
        if (m.react) await m.react('❌');
        return m.reply(
            `❌ *ʙᴜɪʟᴅ ᴀᴘᴋ ɢᴀɢᴀʟ*\n\n` +
            `> ${e.message}\n\n` +
            `💡 Coba lagi / ganti URL / cek website-nya bisa dibuka.\n${CREDIT}`
        );
    }
}

const __test = {
    _ck, _ld, _hd, buildMultipart, formatSuccess, formatError,
    loadCachedToken, saveCachedToken, parseBuildArgs, guessMime,
    build, scrapeHtml, getHistory, autoRegister,
    pluginConfig, handler, TOKEN_CACHE_FILE,
};

export { pluginConfig as config, handler, __test };