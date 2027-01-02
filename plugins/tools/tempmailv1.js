/**
 *  Tempmail (Tempail) - Auto Direct Link v3
 * -----------------------------
 * Type   : Plugins ESM
 * Creator : Itadori
 * Modified by : Itadori AI (Fixed Undefined & Auto-Extract)
 */
 
import axios from 'axios';

const activeMails = new Map();

const pluginConfig = {
    name: 'tempmailv1',
    alias: ['tempmailv1-tempmail', 'tempmailv1-cekmail', 'tempmailv1-pesanmail', 'temp-mail'],
    category: 'tools',
    description: 'Membuat email sementara dan otomatis mengekstrak link verifikasi dari pesan masuk.',
    usage: '.tempmailv1 | .cekmail <email>',
    example: '.tempmailv1',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

const tempail = {
  api: {
    base: 'https://tempail.top/api',
    endpoints: {
      createEmail: '/email/create/ApiTempail',
      getMessages: (emailToken) => `/messages/${emailToken}/ApiTempail`,
      getMessage: (messageId) => `/message/${messageId}/ApiTempail`
    }
  },
  headers: { 'user-agent': 'Postify/1.0.0' },
  deletedInTimestamp: null,

  createEmail: async () => {
    try {
      const res = await axios.post(
        `${tempail.api.base}${tempail.api.endpoints.createEmail}`,
        null,
        { headers: tempail.headers }
      );
      if (res.data.status !== 'success') return { success: false, code: 500, result: { error: 'Gagal bikin email temp nya bree..' } };

      const { email, email_token: emailToken, deleted_in: deletedIn } = res.data.data;
      tempail.deletedInTimestamp = new Date(deletedIn).getTime();

      return { success: true, code: 200, email, emailToken, deletedIn };
    } catch (e) {
      return { success: false, code: e.response?.status || 500, result: { error: e.message } };
    }
  },

  _isTempMailDeleted: () => {
    if (!tempail.deletedInTimestamp) return false;
    return Date.now() > tempail.deletedInTimestamp;
  },

  getMessages: async (emailToken) => {
    if (!emailToken || typeof emailToken !== 'string' || !emailToken.trim())
      return { success: false, code: 400, result: { error: 'Email token kagak boleh kosong yak bree..' } };

    if (tempail._isTempMailDeleted())
      return { success: false, code: 410, result: { error: 'Email Tempnya udah expired bree..' } };

    try {
      const url = tempail.api.endpoints.getMessages(emailToken);
      const res = await axios.get(`${tempail.api.base}${url}`, { headers: tempail.headers });

      if (res.data.status !== 'success') return { success: false, code: 500, result: { error: 'Gagal ambil list pesan bree..' } };

      const { mailbox, messages } = res.data.data;
      return { success: true, code: 200, mailbox, messages };
    } catch (e) {
      return { success: false, code: e.response?.status || 500, result: { error: e.message } };
    }
  },

  getMessage: async (messageId) => {
    try {
      const url = tempail.api.endpoints.getMessage(messageId);
      const res = await axios.get(`${tempail.api.base}${url}`, { headers: tempail.headers });
      if (res.data.status !== 'success') return null;
      const [msg] = res.data.data;
      return msg;
    } catch {
      return null;
    }
  }
};

async function handler(m, { sock, command, text, usedPrefix }) {
    try {
        const prefix = usedPrefix || '.';
        
        switch (command) {
            case 'tempmailv1':
            case 'tempmail':
            case 'temp-mail': {
                const res = await tempail.createEmail();
                if (!res.success) return await m.reply(res.result.error);
                
                activeMails.set(res.email, res.emailToken);

                await m.reply(`📫 *Email Sementara berhasil dibuat!*
📧 Email: ${res.email}
🕐 Expired: ${res.deletedIn}

Cek inbox otomatis dengan perintah:
\`${prefix}cekmail ${res.email}\``);
                break;
            }

            case 'cekmail': {
                const email = text.trim();
                if (!email) return await m.reply(`❌ Contoh penggunaan:\n\`${prefix}cekmail <alamat_email>\``);

                const token = activeMails.get(email);
                if (!token) return await m.reply(`❌ Email tidak ditemukan di database bot (mungkin bot baru direstart). Silakan buat baru dengan *${prefix}tempmailv1*`);

                const res = await tempail.getMessages(token);
                if (!res.success) return await m.reply(res.result.error);

                if (!res.messages || res.messages.length === 0) {
                    return await m.reply('📭 Belum ada pesan yang masuk. Silakan tunggu beberapa saat lalu cek kembali.');
                }

                // Ambil pesan paling baru secara otomatis tanpa perlu pakai ID
                const latestMsg = res.messages[0];
                const detailMsg = await tempail.getMessage(latestMsg.id);

                let rawContent = detailMsg?.content || '';
                
                // Ekstrak semua URL yang ada di dalam isi pesan email
                const urlRegex = /(https?:\/\/[^\s"'<>]+)/g;
                const extractedLinks = rawContent.match(urlRegex) || [];
                const uniqueLinks = [...new Set(extractedLinks)];

                let linkText = 'Tidak ada link verifikasi ditemukan di pesan ini.';
                if (uniqueLinks.length > 0) {
                    linkText = uniqueLinks.map((link, idx) => `*${idx + 1}.* ${link}`).join('\n');
                }

                await m.reply(`📥 *Pesan Terbaru Berhasil Ditemukan!*
📫 Email: ${res.mailbox}

📌 *Subjek:* ${latestMsg.subject || '(Tanpa Subjek)'}
👤 *Dari:* ${detailMsg?.from || 'Sistem'}

🔗 *Link Verifikasi Otomatis:*
${linkText}`);
                break;
            }

            case 'pesanmail': {
                const id = text.trim();
                if (!id) return await m.reply(`❌ Contoh:\n\`${prefix}pesanmail <message_id>\``);

                const msg = await tempail.getMessage(id);
                if (!msg) return await m.reply('❌ Pesan tidak ditemukan.');

                const rawContent = msg.content || '';
                const urlRegex = /(https?:\/\/[^\s"'<>]+)/g;
                const uniqueLinks = [...new Set(rawContent.match(urlRegex) || [])];
                let linkSection = uniqueLinks.length > 0 ? '\n\n🔗 *Link:\n* ' + uniqueLinks.join('\n') : '';

                await m.reply(`📨 *Isi Pesan*\n📌 Subjek: ${msg.subject}\n\n${msg.content.replace(/<[^>]*>/g, '').trim()}${linkSection}`);
                break;
            }
        }
    } catch (error) {
        console.error('Tempmailv1 Error:', error);
        await m.reply('❌ *GAGAL*\n\n> ' + error.message);
    }
}

export { pluginConfig as config, handler };