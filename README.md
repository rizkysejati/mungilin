# Mungilin

Website gratis untuk mengecilkan ukuran foto. Semua diproses di peramban; foto tidak diunggah ke server.

## Versi 1
- Unggah: klik, seret-lepas, tempel (Ctrl+V), kamera HP
- Kompres dengan target ukuran (KB) atau slider kualitas
- Format hasil JPG, PNG, WebP (bila peramban mendukung)
- Ubah dimensi: sisi terpanjang atau persen
- EXIF/lokasi terbuang otomatis
- Mode terang/gelap, halaman Privasi

## Versi 2 (bertahap lewat PR)
- Banyak foto sekaligus (maks. 50), ringkasan total, unduh ZIP
- Pembanding geser sebelum/sesudah dengan zoom 2× dan 4×
- "Pakai file asli, hapus EXIF saja" bila hasil malah membengkak (tanpa kompres ulang)
- Pilihan mempertahankan EXIF (JPG ke JPG)
- Saran WebP per foto bila PNG terpaksa diperkecil dimensinya

## Versi 3
- Halaman Ubah ukuran: piksel, persen, preset pas foto dan media sosial
- Halaman Ubah format: JPG, PNG, WebP (juga dari GIF, BMP, SVG)
- HEIC (iPhone) bisa dibuka di semua alat; pustaka heic-to (LGPL-3.0) dimuat hanya saat dibutuhkan
- Halaman Potong dan putar: rasio bebas/preset, 90°, sudut bebas, balik

## Versi 4
- Foto ke PDF: urutkan, ukuran kertas, margin, tingkat kompresi (pdf-lib, dimuat saat dipakai)
- PDF ke foto: JPG/PNG, 96-300 dpi, ZIP (PDF.js)
- Kompres PDF: halaman dirender ulang jadi gambar (teks tidak bisa dipilih lagi)
- Watermark teks atau logo: 9 posisi, kepekatan, ukuran, ulang (tile), banyak foto

## Versi 5
- Pas foto 2x3, 3x4, 4x6 (300 dpi), lembar 4R/A4, latar merah/biru untuk latar polos
- Lihat EXIF (kamera, waktu, GPS) dan hapus tanpa kompres ulang
- Palet warna dari foto: salin HEX/CSS atau unduh PNG
- Favicon.ico dan ikon PNG 16 sampai 512 px dalam ZIP

## Versi 6
- Halaman Bantuan (FAQ) dan Tentang
- Cari alat dengan Ctrl+K atau tombol ⌕
- SEO: canonical, gambar pratinjau, sitemap.xml, robots.txt, halaman kompres 100/200/500 KB
- PWA: bisa dipasang dan dipakai offline (HEIC dan PDF setelah pernah dipakai)

## Versi 7
- Ukuran minimal dan maksimal (mis. 100-200 KB) untuk berkas pendaftaran
- Gabung beberapa PDF, ambil halaman tertentu, atau pisah per halaman
- Sensor foto: kotak hitam, mosaik, atau buram
- Foto tanda tangan di kertas jadi PNG transparan

## Versi 8
- Watermark "HANYA UNTUK ..." untuk salinan KTP dan dokumen

## Menjalankan lokal
`python -m http.server 8000` lalu buka http://localhost:8000

## Pustaka
UPNG.js dan pako (kompres PNG) serta JSZip (ZIP), lisensi MIT, disalin di `js/vendor/`, dimuat hanya saat dibutuhkan.

## Rencana
v2 batch, ZIP, pembanding geser. v3 ubah ukuran, format (HEIC), potong/putar. v4 PDF, watermark. v5 pas foto, EXIF, palet, favicon. v6 PWA dan SEO. v7 performa.
