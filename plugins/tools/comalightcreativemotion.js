'use strict';

import axios from 'axios';
import crypto from 'crypto';

const cfg = {
  key: 'AIzaSyDtG1AU22ErnQD60AzBAcaknySiz9_CEq0',
  idt: 'https://www.googleapis.com/identitytoolkit/v3/relyingparty',
  stk: 'https://securetoken.googleapis.com/v1/token',
  vfy: 'https://us-central1-alight-creative.cloudfunctions.net/verifyPurchase'
};

const dip = () => [crypto.randomInt(1,255), crypto.randomInt(0,255), crypto.randomInt(0,255), crypto.randomInt(1,255)].join('.');

const sp = h => ({
  ...h,
  'x-forwarded-for': dip(),
  'x-real-ip': dip(),
  'client-ip': dip(),
  'x-client-ip': dip(),
  'x-originating-ip': dip(),
  'x-cluster-client-ip': dip()
});

const h1 = {
  'content-type': 'application/json',
  'x-android-package': 'com.alightcreative.motion',
  'x-android-cert': 'ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8',
  'user-agent': 'dalvik/2.1.0 (linux; u; android 15; 23127pn0cc build/bp1a.250505.005)'
};

const h2 = {
  'content-type': 'application/json; charset=utf-8',
  'user-agent': 'okhttp/3.12.1',
  'accept-encoding': 'gzip'
};

const bad = e => {
  const d = e.response?.data;
  return d ? (typeof d === 'object' ? JSON.stringify(d) : String(d)) : e.message;
};

async function link(email) {
  const c1 = { identifier: email, continueUri: 'http://localhost' };
  const c2 = {
    requestType: 6,
    email: email,
    androidInstallApp: true,
    canHandleCodeInApp: true,
    continueUrl: 'https://alightcreative.com?ui_sid=0366624874&ui_sd=0',
    iosBundleId: 'com.alightcreative.motion',
    androidPackageName: 'com.alightcreative.motion',
    androidMinimumVersion: '585',
    clientType: 'CLIENT_TYPE_ANDROID'
  };
  try {
    await axios.post(`${cfg.idt}/createAuthUri?key=${cfg.key}`, c1, { headers: sp(h1) });
    const r = await axios.post(`${cfg.idt}/getOobConfirmationCode?key=${cfg.key}`, c2, { headers: sp(h1) });
    return { ok: true, r: r.data };
  } catch (e) {
    return { ok: false, why: bad(e) };
  }
}

function code(raw) {
  if (!raw) return null;
  let s = String(raw).replace(/&/g, '&');
  try {
    s = decodeURIComponent(s);
  } catch {}
  try {
    const u = new URL(s);
    let c = u.searchParams.get('oobCode');
    if (!c) {
      const n = u.searchParams.get('link') || u.searchParams.get('q') || u.searchParams.get('url');
      if (n) {
        try {
          c = new URL(n).searchParams.get('oobCode');
        } catch {}
      }
    }
    if (c) return c.replace(/[^a-zA-Z0-9_-]/g, '');
  } catch {}
  const m = s.match(/oobCode=([a-zA-Z0-9_-]+)/i);
  if (m) return m[1];
  const t = raw.trim();
  if (/^[a-zA-Z0-9_-]{10,}$/.test(t) && !t.includes('://')) return t;
  return null;
}

async function auth(email, raw) {
  const c = code(raw);
  if (!c) return { ok: false, why: 'Code tidak ditemukan' };
  try {
    const a = await axios.post(`${cfg.idt}/emailLinkSignin?key=${cfg.key}`, {
      email: email,
      oobCode: c,
      clientType: 'CLIENT_TYPE_ANDROID'
    }, { headers: sp(h1) });
    let u = null;
    try {
      const b = await axios.post(`${cfg.idt}/getAccountInfo?key=${cfg.key}`, {
        idToken: a.data.idToken
      }, { headers: sp(h1) });
      u = b.data?.users?.[0] || null;
    } catch {}
    return {
      ok: true,
      email: email,
      id: a.data.idToken,
      ref: a.data.refreshToken,
      uid: a.data.localId,
      baru: !!a.data.isNewUser,
      user: u
    };
  } catch (e) {
    return { ok: false, why: bad(e) };
  }
}

async function pro(id) {
  const o = 'neo-' + crypto.randomBytes(6).toString('hex');
  const b = {
    data: {
      productId: 'am.full.sub.annual.19q4',
      token: 'mmgaobamlahbbeccfplmbkbb.AO-J1OzqG0or_GJJIx-ms8GrTm-jaglCRfhQSRPUZKpl2YspYS-oN7_94uv8RC5vQbvd_Ios2pPDStZ2n7F0hLE3FiOU7HS3R6Fquulv5xLXFECSv4ctElw',
      skuType: 'subs',
      orderId: o
    }
  };
  const h = {
    ...h2,
    authorization: 'Bearer ' + id,
    'firebase-instance-id-token': 'cSDnCyp3T-uwp07z3tL86T:APA91bFkmvvsHw5nnqa1SBFci-99DRsKClLiETdRrVcJjS5yBx1v_FbCb1d8WhBuea_zmwnYBktyTIzcRhN4b6uNOUur9wPc0gKXmJDoZic0LhNq5V2s0xI'
  };
  try {
    const r = await axios.post(cfg.vfy, b, { headers: sp(h) });
    return { ok: true, order: o, r: r.data };
  } catch (e) {
    return { ok: false, why: bad(e) };
  }
}

const pluginConfig = {
    name: 'amv2',
    alias: ['alightmotion2', 'amprem2'],
    category: 'tools',
    description: 'Membuat akun Alight Motion Premium otomatis.',
    usage: '.amv2 <email> atau .amv2 <email> | <link_verifikasi>',
    example: '.amv2 contoh@gmail.com\n.amv2 contoh@gmail.com | https://...',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 15,
    energi: 5,
    isEnabled: true
};

const sessions = new Map();

async function handler(m, { sock, text, usedPrefix, command }) {
    try {
        if (!text) {
            let guideMsg = `🌸 *ALIGHT MOTION V2 - チュートリアル (TUTOR)* 🌸\n\n`;
            guideMsg += `> _"Customize your editing workflow seamlessly!"_\n\n`;
            guideMsg += `| Parameter | Keterangan / Penggunaan |\n`;
            guideMsg += `| :--- | :--- |\n`;
            guideMsg += `| *Kirim Link* | \`${usedPrefix}${command} emailkamu@gmail.com\` |\n`;
            guideMsg += `| *Verifikasi* | \`${usedPrefix}${command} email | link_verifikasi\` |\n`;
            guideMsg += `| *Status* | ⛩️ Standby & Free |\n\n`;
            guideMsg += `_By Itadori_ 🍡`;

            return await sock.sendMessage(m.chat, { text: guideMsg }, { quoted: m });
        }

        const sender = m.sender;

        if (text.includes('|')) {
            const parts = text.split('|').map(p => p.trim());
            const em = parts[0];
            const linkUrl = parts[1];
            
            if (!em || !linkUrl) {
                return await m.reply(`🌸 *Gomen nasai!* Format salah.\n> Gunakan: \`${usedPrefix}${command} email@example.com | link_verifikasi\``);
            }
            
            if (!sessions.has(sender)) {
                sessions.set(sender, {});
            }
            sessions.get(sender).email = em;
            
            await m.react('⏳');
            await m.reply(`🌸 *Shoubashi!* Memverifikasi akun Alight Motion...`);

            const v = await auth(em, linkUrl);
            if (!v.ok) {
                await m.react('❌');
                return await m.reply(`🌸 *[ 認証エラー - ERROR ]*\n\n> Gagal verifikasi: ${v.why}`);
            }
            
            await sock.sendMessage(m.chat, { 
                text: `🌸 *[ ログイン成功 - SUCCESS ]* 🌸\n\n| Informasi | Keterangan |\n| :--- | :--- |\n| *Email* | \`${v.email}\` |\n| *Akun Baru* | ${v.baru ? 'Ya (新規)' : 'Tidak (既存)'} |\n\n⏳ *Sedang memproses paket premium...*` 
            }, { quoted: m });
            
            const q = await pro(v.id);
            if (q.ok) {
                const sessionData = sessions.get(sender) || {};
                sessionData.email = em;
                sessionData.id = v.id;
                sessionData.ref = v.ref;
                sessionData.uid = v.uid;
                sessionData.pro = true;
                sessions.set(sender, sessionData);
                
                let successMsg = `🌸 *[ プレミアム成功 - AM PRO ]* 🌸\n\n`;
                successMsg += `| Informasi | Keterangan |\n`;
                successMsg += `| :--- | :--- |\n`;
                successMsg += `| *Email* | \`${em}\` |\n`;
                successMsg += `| *Order ID* | \`${q.order}\` |\n`;
                successMsg += `| *Status* | 🔓 Active / Premium |\n\n`;
                successMsg += `🎉 Akun Alight Motion berhasil dipremiumkan!\n_By Itadori_ ⛩️`;

                await m.react('✅');
                return await sock.sendMessage(m.chat, { text: successMsg }, { quoted: m });
            } else {
                await m.react('❌');
                return await m.reply(`🌸 *[ プレミアムエラー - ERROR ]*\n\n> Gagal memproses: ${q.why}`);
            }
        } else {
            const isEmail = text.includes('@') && !text.includes('http');
            const isLink = text.includes('http') || text.includes('oobCode');

            if (isEmail) {
                const em = text.trim();
                
                await m.react('⏳');
                await m.reply(`🌸 *Motto matte ne...* Mengirim link verifikasi ke \`${em}\`...`);

                const r = await link(em);
                if (r.ok) {
                    if (!sessions.has(sender)) {
                        sessions.set(sender, {});
                    }
                    sessions.get(sender).email = em;
                    
                    let sentMsg = `🌸 *[ リンク送信 - SENT ]* 🌸\n\n`;
                    sentMsg += `| Informasi | Keterangan |\n`;
                    sentMsg += `| :--- | :--- |\n`;
                    sentMsg += `| *Email* | \`${em}\` |\n`;
                    sentMsg += `| *Status* | 📨 Cek inbox / spam |\n\n`;
                    sentMsg += `> Lanjut kirim link verifikasinya dengan cara:\n\`${usedPrefix}${command} ${em} | <link_verifikasi>\`\n\n_By Itadori_ 🌸`;

                    await m.react('✅');
                    return await sock.sendMessage(m.chat, { text: sentMsg }, { quoted: m });
                } else {
                    await m.react('❌');
                    return await m.reply(`🌸 *[ 送信エラー - ERROR ]*\n\n> Gagal mengirim link: ${r.why}`);
                }
            } else if (isLink) {
                const session = sessions.get(sender);
                let em = session?.email || null;
                
                if (!em) {
                    return await m.reply(`🌸 *Dame desu!* Email tidak ditemukan dalam sesi.\n> Gunakan format: \`${usedPrefix}${command} email@example.com | link_verifikasi\``);
                }
                
                await m.react('⏳');
                await m.reply(`🌸 *Shoubashi!* Memverifikasi link untuk \`${em}\`...`);

                const v = await auth(em, text);
                if (!v.ok) {
                    await m.react('❌');
                    return await m.reply(`🌸 *[ 認証エラー - ERROR ]*\n\n> Gagal verifikasi: ${v.why}`);
                }
                
                const q = await pro(v.id);
                if (q.ok) {
                    let successMsg = `🌸 *[ プレミアム成功 - AM PRO ]* 🌸\n\n`;
                    successMsg += `| Informasi | Keterangan |\n`;
                    successMsg += `| :--- | :--- |\n`;
                    successMsg += `| *Email* | \`${em}\` |\n`;
                    successMsg += `| *Order ID* | \`${q.order}\` |\n`;
                    successMsg += `| *Status* | 🔓 Active / Premium |\n\n`;
                    successMsg += `🎉 Akun Alight Motion berhasil dipremiumkan!\n_By Itadori_ ⛩️`;

                    await m.react('✅');
                    return await sock.sendMessage(m.chat, { text: successMsg }, { quoted: m });
                } else {
                    await m.react('❌');
                    return await m.reply(`🌸 *[ プレミアムエラー - ERROR ]*\n\n> Gagal memproses: ${q.why}`);
                }
            } else {
                return await m.reply(`🌸 *Gomen nasai!* Format tidak valid.\n> Ketik \`${usedPrefix}${command}\` untuk melihat panduan tutor.`);
            }
        }
    } catch (error) {
        console.error('AMV2 Plugin Error:', error);
        await m.react('❌');
        await m.reply(`🌸 *[ 致命的なエラー - CRITICAL ]*\n\n> _Gomen_ 😢: ${error.message}`);
    }
}

export { pluginConfig as config, handler };