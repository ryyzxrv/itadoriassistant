ITADORI ASSISTANT - REPLACEBOT PATCH

Isi patch (gunakan path yang sama untuk mengganti file di project):
- config.js
- plugins/owner/setlimitdefault.js
- src/lib/data/database.js
- src/lib/core/plugins.js

Perbaikan:
1. Default limit awal konfigurasi diubah menjadi 25.
2. .setlimitdefault sekarang memakai instance database dari handler, menyimpan setting dengan db.save(), memvalidasi bilangan bulat 1-1000, dan memberi tahu bahwa user lama tidak diubah.
3. Database.setUser() memakai settings.defaultLimit sebagai prioritas untuk user baru, lalu fallback ke config.energi.default.
4. reloadPlugin() menjadi async, menunggu loadPlugin selesai, menggunakan cache-busting, dan mempertahankan plugin lama jika import/registrasi versi baru gagal.
5. Loader tidak lagi menghapus sysinit.js/sysconf.js saat menemukan file tersebut.
6. Log kegagalan import plugin hanya ditampilkan saat DEBUG_PLUGINS=true agar tidak membanjiri log produksi.
7. Token Vercel di config.js dipindah ke process.env.VERCEL_TOKEN. Atur environment variable VERCEL_TOKEN di server sebelum memakai fitur deploy.

PENTING:
- Backup empat file lama sebelum replace.
- Setelah replace, restart bot.
- .setlimitdefault hanya mengubah default untuk user yang dibuat setelah perubahan. Data limit/energi user lama tidak dimigrasikan.
- Energi command dan energi RPG tetap terpisah.
- Token Vercel yang sebelumnya pernah terekspos harus dicabut/dirotasi di dashboard Vercel. Jangan gunakan token lama.

Validasi yang dilakukan:
- node --check config.js
- node --check plugins/owner/setlimitdefault.js
- node --check src/lib/data/database.js
- node --check src/lib/core/plugins.js

Catatan: syntax check lolos. Integrasi runtime WhatsApp, persistence di server, dan semua mode .pluginscheck belum diuji langsung pada instance bot aktif.
