ITADORI ASSISTANT — REPLACEBOT PATCH 02
========================================

File pengganti:
- src/lib/core/plugin-audit.js

Perubahan:
- Verifikasi Gemini dipindahkan ke child process terisolasi.
- Batas waktu Gemini tetap 20 detik.
- Jika timeout, proses child dihentikan dengan SIGKILL oleh execFile.
- AbortController dari tombol Stop diteruskan ke proses verifikasi Gemini.
- Output jawaban Gemini tetap ditangkap dan dimasukkan ke laporan audit.
- Import dan dry-run yang sudah terisolasi tetap dipertahankan.
- Empat mode audit (syntax, dry, gemini, full) tetap dipertahankan.

Pemasangan:
1. Backup src/lib/core/plugin-audit.js lama.
2. Ekstrak ZIP dari root project Itadori Assistant.
3. Replace file sesuai struktur folder.
4. Jalankan: node --check src/lib/core/plugin-audit.js
5. Restart bot dan uji .pluginscheck gemini serta .pluginscheck full.

Validasi yang dilakukan:
- node --check pada plugin-audit.js dan pluginscheck.js: PASS.
- Smoke test terisolasi dengan plugin mock yang sengaja error dan Gemini mock: PASS.

Batasan:
- Smoke test bukan pengujian koneksi WhatsApp atau API Gemini produksi.
- Timeout menghentikan proses Node child audit; tidak menjamin menghentikan proses eksternal
  yang mungkin sudah dibuat plugin Gemini di luar child process.
