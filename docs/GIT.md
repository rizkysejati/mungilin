# Riwayat versi
- v1: kerangka, tema pastel, kompres satu foto (target ukuran dan kualitas), halaman privasi
- v2 (PR 1): banyak foto sekaligus, ringkasan, unduh ZIP
- v2 (PR 2): pembanding geser sebelum/sesudah dengan zoom
- v2 (PR 3): daftar foto dipindah ke atas pratinjau
- v2 (PR 4): pakai file asli tanpa EXIF bila hasil membengkak
- v2 (PR 5): pilihan simpan atau hapus EXIF
- v2 (PR 6): saran WebP untuk PNG yang terpaksa diperkecil
- v3: halaman ubah ukuran
- v3: halaman ubah format
- v3: dukungan HEIC (iPhone)
- v3: potong dan putar
- v4: foto ke PDF
- v4: PDF ke foto
- v4: kompres PDF
- v4: watermark
- v5: pas foto
- v5: lihat dan hapus EXIF
- v5: palet warna
- v5: favicon dan ikon aplikasi
- v6: halaman Bantuan dan Tentang
- v6: pencarian alat Ctrl+K
- v6: SEO, sitemap, halaman kompres 100/200/500 KB
- v6: PWA (pasang di HP, offline)
- v7: target rentang ukuran (minimal dan maksimal)
- v7: gabung dan pisah PDF
- v7: sensor dan buram foto
- v7: tanda tangan transparan
- v8: watermark salinan KTP

## Pertama kali saja
1. Buat repo kosong `mungilin` di GitHub.
2. Di folder proyek: `git init -b main` lalu `git remote add origin https://github.com/rizkysejati/mungilin.git`

## Tiap versi
    git add -A
    git commit -m "judul commit"
    git tag v1
    git push origin main --tags

## Deploy Vercel (sekali)
Vercel > Add New > Project > impor repo `mungilin` > Framework Preset: Other > Deploy.
Setelah itu setiap push ke `main` otomatis tayang. Tekan Ctrl+F5 untuk memuat versi baru.
