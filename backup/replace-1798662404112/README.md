# Itadori Assistant — Unified Optimization Patch

## Perubahan
- Cache thumbnail memakai TTL 30 menit dan LRU dengan batas 32 buffer sumber serta 24 hasil JPEG; cache tidak tumbuh tanpa batas.
- Memperbaiki daftar preload thumbnail agar semua URL feature thumbnail ikut diproses.
- Notifikasi TikTok menyimpan `lastVideoId` setelah pesan berhasil dikirim; kegagalan pengiriman bisa dicoba kembali pada siklus berikutnya.
- Tetap satu username per grup; grup yang memakai username sama berbagi satu request API per siklus; interval tetap 15 menit dan scheduler tetap mencegah overlap.
- `.setmenu` sekarang diterapkan pada `.menu` dan `.allmenu`: V1 native flow + audio, V2 native flow tanpa audio, V4 text-only tanpa banner/audio, V5 RichMenu HTML. V3 masih memakai alur native flow yang sama dengan V2.
- Copy menu dirapikan dan default `ui.menuVariant` ditetapkan ke V1.

## File
- `config.js`
- `src/lib/core/media.js`
- `src/lib/features/tiktok-video-notif.js`
- `plugins/main/menu.js`
- `plugins/main/allmenu.js`
- `plugins/owner/setmenu.js`

## Validasi dan batasan
Semua file JavaScript yang berubah serta file yang menjadi target dynamic import lolos `node --check`. Belum dilakukan uji integrasi WhatsApp/API TikTok langsung. Jika WhatsApp menerima pesan tetapi proses database gagal tepat setelahnya, pengumuman dapat terkirim ulang pada pemeriksaan berikutnya; exactly-once memerlukan idempotency/ledger delivery yang lebih kuat.
