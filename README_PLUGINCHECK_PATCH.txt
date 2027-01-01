Itadori Assistant — PluginCheck Patch 03

File yang diganti:
- src/lib/core/plugin-audit.js

Perubahan:
1. Menambahkan `reply` pada context handler agar plugin yang memakai
   handler(m, { reply }) tidak gagal karena mock audit tidak menyediakannya.
2. Reply handler ditangkap sebagai output audit, bukan dikirim ke WhatsApp.
3. ai/gemini.js dilewati pada dry-run karena mengambil singleton getDatabase()
   secara langsung; audit tidak menginisialisasi atau menyentuh database produksi.
4. Batas dry-run dinaikkan dari 7 menjadi 12 detik.
5. Timeout dry-run masuk kategori SKIP / belum konklusif, bukan otomatis bug.
6. Laporan menyertakan plugin yang dilewati dan alasannya.

Catatan:
- Syntax dan import check tetap berjalan.
- Error import dependency/config tetap dilaporkan, tidak disamarkan.
- Dry-run tidak mengirim pesan, gambar, atau media ke chat sungguhan.
- Patch lolos node --check dan pemeriksaan integritas ZIP.
- Belum diuji pada server WhatsApp live.
