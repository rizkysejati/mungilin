# Panduan edit
| Ingin ubah | File |
|---|---|
| Warna palet | `css/style.css`, bagian `:root` paling atas |
| Teks beranda | `index.html` |
| Tombol preset KB | `index.html`, atribut `data-kb` |
| Pengaturan bawaan | `js/kompres/halaman.js`, variabel `BAWAAN` |
| Batas ukuran file (60 MB) | `js/core/unggah.js` |
| Cara mencari target ukuran | `js/kompres/mesin.js`, fungsi `cariTarget` |
| Logo | `assets/logo.svg` |
| Jumlah foto maksimal / diproses bersamaan | `js/kompres/halaman.js`, `MAKS` dan `PARALEL` |
| Pembanding geser dan zoom | `js/kompres/banding.js` |
| Buang metadata tanpa kompres ulang | `js/kompres/metadata.js` |
| Pilihan rasio potong | `pages/potong.html`, `select id="rasio"` |
| Daftar preset ukuran | `js/resize/halaman.js`, variabel `PRESET` |
| Daftar file dan ZIP untuk halaman alat | `js/core/alat.js` |
| Posisi, miring, dan jarak watermark | `js/watermark/halaman.js`, fungsi `tempel` |
| Ukuran pas foto dan kertas | `js/pasfoto/halaman.js`, `UKURAN` dan `KERTAS` |
| Warna latar pas foto | `pages/pas-foto.html`, `select id="latar"` |
| Daftar ukuran ikon favicon | `js/favicon/halaman.js`, `DAFTAR` |
| Pertanyaan di halaman Bantuan | `pages/bantuan.html` (ubah juga blok `application/ld+json` di atasnya) |
| Daftar alat di pencarian (tambahkan setiap ada alat baru) | `js/ui/cari.js`, `ALAT` |
| Alamat situs untuk SEO (kalau ganti domain) | `sitemap.xml`, `robots.txt`, tag `canonical` dan `og:` di tiap halaman |
| Gambar pratinjau saat link dibagikan | `assets/pratinjau.png` (1200×630) |
| File baru supaya ikut offline, dan nomor versi cache | `sw.js`, `AWAL` dan `VERSI` |
