/**
‎✧ Name   : foto live
‎✧ Creator  : Rin imup
‎✧ Category : tools
‎✧ sumber : https://whatsapp.com/channel/0029Vb6EHtR5Ui2gHMW9zX2x
‎✧ *Note* : foto live guna nya ya ga guna 👍
‎**/

import fs from 'fs';
import os from 'os';
import flPath from 'path';
import ffFotoLive from 'fluent-ffmpeg';
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@rexxhayanasidev/elaina-baileys';

const pluginConfig = {
    name: 'fotolive',
    alias: ['livephoto', 'livepic'],
    category: 'tools',
    description: 'Membuat tampilan Foto Live di WhatsApp dari video',
    usage: '.fotolive (balas video)',
    example: '.fotolive',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
};

async function handler(m, { sock, conn }) {
    const client = sock || conn;
    const flTmpVideo = flPath.join(os.tmpdir(), `lv_video_${Date.now()}.mp4`);
    const flTmpThumb = flPath.join(os.tmpdir(), `lv_thumb_${Date.now()}.jpg`);

    try {
        const q = m.quoted ? m.quoted : m;
        const rawMsg = q.message || q.msg || q;
        const videoObj = rawMsg?.videoMessage || (q.mimetype?.includes('video') ? q : null);
        const mime = q.mimetype || rawMsg?.mimetype || videoObj?.mimetype || q.mediaType || '';

        if (!mime.includes('video') && !videoObj) {
            return m.reply('Balas/reply video yang valid untuk dijadikan Live Photo ya kak~');
        }

        if (m.react) {
            await m.react('⏳');
        }

        let flVideoBuffer;
        
        if (typeof q.download === 'function') {
            flVideoBuffer = await q.download();
        } else if (typeof m.download === 'function') {
            flVideoBuffer = await m.download();
        } else if (client?.downloadMediaMessage) {
            flVideoBuffer = await client.downloadMediaMessage(q);
        }

        if (!flVideoBuffer || flVideoBuffer.length === 0) {
            if (m.react) await m.react('❌');
            return m.reply('Gagal mendownload video kak~');
        }

        fs.writeFileSync(flTmpVideo, flVideoBuffer);

        // Ekstrak frame ke-1 video
        await new Promise((resolve, reject) => {
            ffFotoLive(flTmpVideo)
                .outputOptions(['-vframes 1', '-q:v 2'])
                .output(flTmpThumb)
                .on('end', resolve)
                .on('error', reject)
                .run();
        });

        if (!fs.existsSync(flTmpThumb)) {
            throw new Error('Gagal mengekstrak thumbnail dari video.');
        }

        const flThumbBuffer = fs.readFileSync(flTmpThumb);

        // Upload media via uploader native Itadori-md-baileys
        const uploadFn = client.waUploadToServer 
            ? client.waUploadToServer.bind(client) 
            : (client.uploader ? client.uploader.bind(client) : null);

        if (!uploadFn) {
            throw new Error('Fungsi upload server tidak ditemukan di client.');
        }

        const flImageMedia = await prepareWAMessageMedia(
            { image: flThumbBuffer },
            { upload: uploadFn }
        );

        const flVideoMedia = await prepareWAMessageMedia(
            { video: flVideoBuffer },
            { upload: uploadFn }
        );

        // Rakit pesan Live Photo utama (Image Message)
        const flPhotoMsg = generateWAMessageFromContent(
            m.chat,
            {
                imageMessage: {
                    ...flImageMedia.imageMessage,
                    contextInfo: { pairedMediaType: 5, statusSourceType: 0 }
                }
            },
            { quoted: m }
        );
        
        // Relay 1: Mengirim Foto Utama
        await client.relayMessage(m.chat, flPhotoMsg.message, { messageId: flPhotoMsg.key.id });

        // Relay 2: Mengisipkan Gerakan Video di belakang Foto (Live/Motion)
        await client.relayMessage(
            m.chat,
            {
                videoMessage: {
                    ...flVideoMedia.videoMessage,
                    contextInfo: { pairedMediaType: 6, statusSourceType: 0 }
                },
                messageContextInfo: {
                    messageAssociation: { associationType: 12, parentMessageKey: flPhotoMsg.key }
                }
            },
            {}
        );

        if (m.react) {
            await m.react('✅');
        }

    } catch (e) {
        console.error('fotolive error:', e);
        if (m.react) await m.react('❌');
        m.reply('❌ Gagal membuat foto live-nya kak~ coba lagi nanti ya 🌸');
    } finally {
        try { if (fs.existsSync(flTmpVideo)) fs.unlinkSync(flTmpVideo); } catch (_) {}
        try { if (fs.existsSync(flTmpThumb)) fs.unlinkSync(flTmpThumb); } catch (_) {}
    }
}

export { pluginConfig as config, handler };