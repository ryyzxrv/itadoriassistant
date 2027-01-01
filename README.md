# Itadori Assistant — Replacement Files

Paket ini berisi file pengganti langsung untuk root project Itadori Assistant. Tidak ada folder pembungkus tambahan.

## Isi
- `src/lib/core/command-ui.js` — presenter kartu command terpusat; membaca variant global dari database.
- `src/lib/core/media.js` — pool banner fitur dari database, pemilihan acak tanpa pengulangan berturut-turut, serta cache TTL/LRU terbatas.
- `plugins/owner/setmenu.js` — menyimpan variant menu sekaligus variant UI command global dan memverifikasi hasil save.
- `plugins/owner/setthumb.js` — mendukung pengelolaan pool banner melalui `.setthumb feature list`, `.setthumb feature <url>`, dan `.setthumb feature reset`.
- `plugins/main/ping.js` — memakai presenter UI global; mendukung kartu HTML saat variant 3/5, banner acak pada variant 1/2, dan teks minimal pada variant 4.
- `plugins/main/sc.js` — memakai presenter UI global dan pool banner acak.

## Pemasangan
1. Matikan bot.
2. Ekstrak isi ZIP langsung ke folder utama project (root yang berisi `index.js`).
3. Izinkan replace/overwrite file dengan nama sama.
4. Jangan hapus folder `database`, `session`, atau file konfigurasi lain.
5. Nyalakan bot kembali.

## Penggunaan
- `.setmenu 1` sampai `.setmenu 5` mengatur variant menu dan command card yang sudah memakai presenter terpusat.
- `.setthumb feature list` melihat pool banner.
- `.setthumb feature https://...` menambahkan banner.
- `.setthumb feature reset` kembali ke pool banner default.

## Catatan kompatibilitas
- Variant 3 dan 5 menggunakan rich HTML card; dukungan tampilan bergantung pada versi WhatsApp klien. Jika pengiriman rich card gagal, modul mengirim fallback pesan biasa.
- Thumbnail hasil downloader/search tetap memakai gambar konten aslinya; tidak dipaksa menjadi banner acak.
- Patch ini mengintegrasikan presenter global pada `.ping` dan `.sc` serta memperbaiki pemilihan banner pada semua pemanggil `getRandomFeatureThumb()` yang sudah ada. Plugin lain yang membangun UI sendiri perlu dimigrasikan ke `sendCommandCard()` agar ikut mengikuti semua variant.
- Pengujian yang dilakukan: pemeriksaan syntax `node --check` pada seluruh file JavaScript pengganti. Pengiriman langsung ke WhatsApp belum diuji dengan session aktif.
