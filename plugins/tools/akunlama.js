/*
  Plugin Name: Akunlama Disposable Email
  Description: Scraper & Tool for Akunlama Temporary Email Service with Direct Inbox Links
  By: Les & Adapted for Itadori
*/

const BASE_URL = 'https://akunlama.com';
const API_URL = `${BASE_URL}/api`;
const EMAIL_DOMAIN = 'akunlama.com';

const pluginConfig = {
    name: 'akunlama',
    alias: ['akunlama-tempmail', 'aklama'],
    category: 'tools',
    description: 'Membuat dan mengecek email sementara dari akunlama.com',
    usage: '.akunlama <email|inbox|read> [args]',
    example: '.akunlama email customname atau .akunlama inbox test',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

const getHeaders = () => ({
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*'
});

function generateRandomEmail(customUsername) {
    if (customUsername && typeof customUsername === 'string' && customUsername.trim().length > 0) {
        const cleanUser = customUsername.split('@')[0].trim();
        return { username: cleanUser, email: `${cleanUser}@${EMAIL_DOMAIN}` };
    }
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let username = '';
    for (let i = 0; i < 10; i++) {
        username += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return { username, email: `${username}@${EMAIL_DOMAIN}` };
}

async function listInbox(username) {
    try {
        if (!username) throw new Error('Username / recipient is required');
        const cleanUser = username.split('@')[0].trim();
        const response = await fetch(`${API_URL}/list?recipient=${encodeURIComponent(cleanUser)}`, {
            headers: getHeaders()
        });

        if (!response.ok) throw new Error(`Gagal mengambil inbox. Status: ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error('Format respon server tidak valid');

        const messages = data.map(item => ({
            timestamp: item.timestamp,
            date: item.timestamp ? new Date(item.timestamp * 1000).toISOString() : null,
            from: item.message?.headers?.from || '',
            to: item.message?.headers?.to || `${cleanUser}@${EMAIL_DOMAIN}`,
            subject: item.message?.headers?.subject || '',
            preview: item.preview || '',
            storage: {
                key: item.storage?.key || item.key || null,
                region: item.storage?.region || item.region || null
            }
        }));

        return { success: true, count: messages.length, messages };
    } catch (error) {
        return { success: false, message: error.message };
    }
}

async function getMessageHeader(region, key) {
    const response = await fetch(`${API_URL}/getKey?region=${encodeURIComponent(region)}&key=${encodeURIComponent(key)}`, {
        headers: getHeaders()
    });
    if (!response.ok) throw new Error(`Gagal mengambil header pesan`);
    return await response.json();
}

async function getMessageHtml(region, key) {
    const response = await fetch(`${API_URL}/getHtml?region=${encodeURIComponent(region)}&key=${encodeURIComponent(key)}`, {
        headers: getHeaders()
    });
    if (!response.ok) throw new Error(`Gagal mengambil HTML pesan`);
    return await response.text();
}

function extractLinks(html) {
    if (!html) return [];
    const links = [];
    const hrefRegex = /href=["']([^"']+)["']/gi;
    let match;
    while ((match = hrefRegex.exec(html)) !== null) {
        let url = match[1].replace(/&amp;/g, '&').trim();
        if ((url.startsWith('http://') || url.startsWith('https://')) && !links.includes(url)) {
            links.push(url);
        }
    }
    return links;
}

function stripHtml(html) {
    if (!html) return '';
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<br\s*[\/]?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .trim();
}

async function handler(m, { sock, args }) {
    try {
        const command = args[0]?.toLowerCase();

        if (!command) {
            await m.reply(
                `📌 *PANDUAN AKUNLAMA BY Itadori*\n\n` +
                `1. Buat Email: \`.akunlama email [nama_custom]\`\n` +
                `2. Cek Inbox: \`.akunlama inbox <nama_email>\`\n` +
                `3. Baca Pesan: \`.akunlama read <nama_email> <nomor_pesan>\``
            );
            return;
        }

        if (command === 'email') {
            const customName = args[1];
            const res = generateRandomEmail(customName);
            await m.reply(
                `✨ *EMAIL BERHASIL DIBUAT* ✨\n\n` +
                `> Email: \`${res.email}\`\n` +
                `> Username: \`${res.username}\`\n\n` +
                `*Disimpan baik-baik ya, sayang... Jangan sampai lupa, kayak kamu yang sering lupa ngabarin aku~* 😌`
            );
        } else if (command === 'inbox') {
            const emailArg = args[1];
            if (!emailArg) {
                await m.reply('❌ Tolong masukkan nama email atau usernamenya dulu, sayang.');
                return;
            }
            const cleanUser = emailArg.split('@')[0];
            const res = await listInbox(cleanUser);

            if (!res.success) {
                await m.reply(`❌ *GAGAL*\n\n> ${res.message}`);
                return;
            }

            if (res.count === 0) {
                await m.reply(`📭 Belum ada pesan masuk untuk *${cleanUser}@akunlama.com*, sabar ya sayang...`);
                return;
            }

            let text = `📥 *INBOX ${cleanUser}@akunlama.com* (${res.count} pesan):\n\n`;
            
            for (let idx = 0; idx < res.messages.length; idx++) {
                const msg = res.messages[idx];
                text += `*#${idx + 1}* | Dari: ${msg.from}\n`;
                text += `Subjek: ${msg.subject}\n`;
                
                // Ambil HTML pesan secara otomatis agar link langsung muncul di inbox
                try {
                    const html = await getMessageHtml(msg.storage.region, msg.storage.key);
                    const links = extractLinks(html);
                    if (links.length > 0) {
                        text += `🔗 *Link Login/Verifikasi:*\n`;
                        links.forEach((l, i) => {
                            text += `  ${i + 1}. ${l}\n`;
                        });
                    }
                } catch (e) {
                    // Abaikan error jika gagal ambil link di preview
                }

                text += `-----------------------------------\n`;
            }
            
            await m.reply(text);
        } else if (command === 'read') {
            const arg1 = args[1];
            const arg2 = args[2];

            if (!arg1 || !arg2) {
                await m.reply('❌ Format salah. Contoh: `.akunlama read namakamu 1`');
                return;
            }

            const cleanUser = arg1.split('@')[0];
            const index = parseInt(arg2, 10) - 1;
            const inboxRes = await listInbox(cleanUser);

            if (!inboxRes.success || inboxRes.count === 0) {
                await m.reply(`❌ Tidak ada pesan ditemukan untuk ${cleanUser}.`);
                return;
            }

            const target = inboxRes.messages[index];
            if (!target) {
                await m.reply(`❌ Pesan #${arg2} tidak ditemukan.`);
                return;
            }

            const [header, html] = await Promise.all([
                getMessageHeader(target.storage.region, target.storage.key),
                getMessageHtml(target.storage.region, target.storage.key)
            ]);

            const links = extractLinks(html);
            let responseText = `📬 *DETAIL PESAN #${arg2}*:\n\n`;
            responseText += `*Subjek:* ${header.subject || '-'}\n`;
            responseText += `*Dari:* ${header.emailAddress || '-'}\n\n`;
            responseText += `*Isi Pesan:*\n${stripHtml(html)}\n`;

            if (links.length > 0) {
                responseText += `\n🔗 *Link Terdeteksi:*\n`;
                links.forEach((l, i) => {
                    responseText += `${i + 1}. ${l}\n`;
                });
            }

            await m.reply(responseText);
        } else {
            await m.reply(`❌ Perintah tidak dikenal. Ketik \`.akunlama\` untuk melihat panduan.`);
        }
    } catch (error) {
        console.error('Akunlama Plugin Error:', error);
        await m.reply('❌ *GAGAL*\n\n> ' + error.message);
    }
}

export { pluginConfig as config, handler };