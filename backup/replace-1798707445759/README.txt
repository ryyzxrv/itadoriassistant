# Itadori Plugin Check Optimization

Isi ZIP:
- `plugins/owner/pluginscheck.js`
- `src/lib/core/plugin-audit.js`

Cara pemasangan:
1. Backup kedua file lama.
2. Ekstrak isi ZIP ke root proyek Itadori (merge folder).
3. Jalankan pemeriksaan syntax:
   `node --check plugins/owner/pluginscheck.js`
   `node --check src/lib/core/plugin-audit.js`
4. Restart bot dan uji `.pluginscheck syntax` terlebih dahulu.

Catatan penting:
- Mode `gemini` melakukan syntax + import lalu memverifikasi maksimal 5 error; tidak menjalankan handler dry-run.
- `dry` menjalankan syntax + import + handler dengan mock context.
- Mock database pada audit ini tidak membaca/menulis database produksi.
- Timeout handler hanya menghentikan penantian audit; JavaScript handler yang sudah berjalan tidak otomatis dihentikan. Ini belum merupakan sandbox proses.
- `loadPlugin()` yang sekarang menelan detail error import, sehingga sebagian kegagalan import akan dilaporkan secara umum. Perbaikan loader memerlukan perubahan terpisah pada `src/lib/core/plugins.js`.
- Stop mencegah pengambilan file baru; pekerjaan yang sedang berjalan diselesaikan sebelum laporan parsial dikirim.
- Audit dibatasi satu sesi aktif untuk mencegah beban paralel ganda.
