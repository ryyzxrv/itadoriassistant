ITADORI — PLUGINS CHECK PATCH

Isi arsip (struktur langsung untuk replacebot):
- plugins/owner/pluginscheck.js
- src/lib/core/plugin-audit.js

Perbaikan utama:
1. Import plugin dan dry-run berjalan di child process terpisah.
2. Batas waktu import 10 detik dan dry-run 7 detik; proses yang timeout dibunuh.
3. Tombol Stop mengirim AbortSignal untuk menghentikan worker syntax/import/dry-run yang sedang aktif.
4. Worker berhenti mengambil file baru setelah Stop dan laporan parsial tetap dibuat.
5. Validasi sesi tombol tetap memeriksa pengirim dan chat.

Pemasangan:
1. Backup dua file lama.
2. Extract isi ZIP ke root project Itadori (jangan masukkan ke folder tambahan).
3. Restart bot.
4. Uji .pluginscheck syntax pada folder kecil, lalu .pluginscheck dry.
5. Uji .pluginscheck full. Saat berjalan, tekan Stop dan pastikan laporan parsial muncul.

Catatan:
- Dry-run memakai mock socket dan mock database di proses terpisah; bukan simulasi seluruh runtime WhatsApp.
- Verifikasi Gemini yang sedang berlangsung memiliki timeout sendiri (20 detik), tetapi tidak menggunakan AbortSignal worker seperti syntax/import/dry-run.
- Lolos node --check bukan pengganti pengujian integrasi pada salinan project.
