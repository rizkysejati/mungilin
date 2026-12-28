# Mungilin

Website gratis untuk mengecilkan ukuran foto. Semua diproses di peramban; foto tidak diunggah ke server.

## Versi 1
- Unggah: klik, seret-lepas, tempel (Ctrl+V), kamera HP
- Kompres dengan target ukuran (KB) atau slider kualitas
- Format hasil JPG, PNG, WebP (bila peramban mendukung)
- Ubah dimensi: sisi terpanjang atau persen
- EXIF/lokasi terbuang otomatis
- Mode terang/gelap, halaman Privasi

## Menjalankan lokal
`python -m http.server 8000` lalu buka http://localhost:8000

## Pustaka
UPNG.js dan pako (lisensi MIT), disalin di `js/vendor/`, hanya dimuat saat kompres PNG.

## Rencana
v2 batch, ZIP, pembanding geser. v3 ubah ukuran, format (HEIC), potong/putar. v4 PDF, watermark. v5 pas foto, EXIF, palet, favicon. v6 PWA dan SEO. v7 performa.
