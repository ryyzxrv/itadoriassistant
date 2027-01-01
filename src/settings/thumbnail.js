/**
———–·「 Information 」·–———
✧ bot name: Itadori assistant
✧ getsc & website: Rayvenspace.my.id
✧ creator/dev: Rayven
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: RayvenY 」·–————
 */
// Bagian config: thumbnail
export default {
  // Dipakai fitur-fitur custom (saran command, editmenu, antinoviewonce, dll):
  // tiap kali kirim pesan, satu gambar diambil ACAK dari daftar ini.
  // Tambah/ganti link di sini kalau mau gambarnya lebih bervariasi.
  featureThumbs: [
    "https://files.catbox.moe/9is33r.jpg",
    "https://files.catbox.moe/j7f02i.jpg",
    "https://cdn.zass.in/P0bAQ7HRMv.jpg",
    "https://files.catbox.moe/3mdody.jpg",
  ],
  thumbUrl: {
    // Thumbnail kecil per fungsi pesan (terpisah)
    small: "https://files.catbox.moe/j7f02i.jpg",
    quoted: "https://files.catbox.moe/q01qw0.jpg",
    location: "https://files.catbox.moe/qd93vd.jpg",
    fakeQuoted: "https://files.catbox.moe/6h7rdc.jpg",
    reply: "https://files.catbox.moe/8pp50p.jpg",
    sewa: "https://files.catbox.moe/1tlydi.jpg",
    ppKosong: "https://cdn.zass.in/Mek743AGot.jpeg",

    // Gambar menu (masing-masing terpisah, allmenu tidak memakai small)
    menu: "https://files.catbox.moe/9is33r.jpg",
    allmenu: "https://files.catbox.moe/9is33r.jpg",
    menuAudio: "https://cdn.zass.in/5TX77qRQTd.mpeg",

    // Gambar sambutan grup
    welcome: "https://cdn.zass.in/P0bAQ7HRMv.jpg",
    goodbye: "https://cdn.zass.in/17Ly3jWUph.jpeg",

    // Gambar pendaftaran
    daftar: "https://files.catbox.moe/3mdody.jpg",
  },

  // Latar canvas = file jpg lokal (tanpa URL). Ganti saja file jpg-nya dengan nama & ukuran yang sama.
  thumbFile: {
    levelup: "src/assets/thumbs/levelup.jpg",
    boostexp: "src/assets/thumbs/boostexp.jpg",
    leaderboard: "src/assets/thumbs/leaderboard.jpg",
    toplevel: "src/assets/thumbs/toplevel.jpg",
    ranklist: "src/assets/thumbs/ranklist.jpg",
  },

  // Ukuran (px) latar canvas. Gambar jpg apa pun otomatis di-crop "cover" ke ukuran ini,
  // tapi paling bagus kalau file jpg-nya dibuat dengan ukuran persis seperti di bawah.
  thumbSize: {
    levelup: { width: 1200, height: 630 }, // kartu landscape: avatar + angka level
    boostexp: { width: 1200, height: 630 }, // kartu landscape: avatar + EXP didapat
    leaderboard: { width: 1080, height: 1560 }, // portrait: header + 10 baris peringkat uang
    toplevel: { width: 1080, height: 1560 }, // portrait: header + 10 baris peringkat level
    ranklist: { width: 1200, height: 1500 }, // portrait: header + grid 3 x 7 pangkat
  },
};
