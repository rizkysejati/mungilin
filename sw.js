// Service worker: situs tetap bisa dibuka tanpa internet.
// Naikkan VERSI setiap kali merilis versi baru.
var VERSI = 'mungilin-v7';
var AWAL = [
  'index.html',
  'pages/bantuan.html',
  'pages/favicon.html',
  'pages/foto-ke-pdf.html',
  'pages/kompres-foto-100kb.html',
  'pages/kompres-foto-200kb.html',
  'pages/kompres-foto-500kb.html',
  'pages/kompres-pdf.html',
  'pages/lihat-exif.html',
  'pages/palet-warna.html',
  'pages/pas-foto.html',
  'pages/pdf-ke-foto.html',
  'pages/potong.html',
  'pages/privasi.html',
  'pages/tentang.html',
  'pages/ubah-format.html',
  'pages/ubah-ukuran.html',
  'pages/watermark.html',
  'pages/gabung-pisah-pdf.html',
  'js/pdf/gabung.js',
  'pages/sensor-foto.html',
  'js/sensor/halaman.js',
  'pages/tanda-tangan.html',
  'js/ttd/halaman.js',
  'css/style.css',
  'js/convert/halaman.js',
  'js/core/alat.js',
  'js/core/unggah.js',
  'js/core/util.js',
  'js/crop/halaman.js',
  'js/exif/halaman.js',
  'js/favicon/halaman.js',
  'js/kompres/banding.js',
  'js/kompres/halaman.js',
  'js/kompres/mesin.js',
  'js/kompres/metadata.js',
  'js/kompres/png-worker.js',
  'js/palet/halaman.js',
  'js/pasfoto/halaman.js',
  'js/pdf/buat.js',
  'js/pdf/ke-foto.js',
  'js/pdf/kompres.js',
  'js/pdf/umum.js',
  'js/resize/halaman.js',
  'js/ui/cari.js',
  'js/ui/komponen.js',
  'js/ui/tema.js',
  'js/watermark/halaman.js',
  'js/vendor/jszip.min.js',
  'assets/logo.svg',
  'assets/icon-192.png',
  'manifest.webmanifest'
];

// Vercel memakai alamat tanpa .html, jadi keduanya disamakan.
function kunci(alamat) {
  var u = new URL(alamat);
  return u.origin + u.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
}
// Respons hasil pengalihan tidak boleh dipakai untuk membuka halaman, jadi dibungkus ulang.
function rapikan(r) {
  return r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r;
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    return Promise.all(AWAL.map(async function (p) {
      var alamat = new URL(p, self.location).href;
      var r = await fetch(kunci(alamat), { cache: 'reload' });
      if (!r.ok) r = await fetch(alamat, { cache: 'reload' });
      if (!r.ok) throw new Error(p);
      await c.put(kunci(alamat), rapikan(r));
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nama) {
    return Promise.all(nama.filter(function (n) { return n.indexOf('mungilin-') === 0 && n !== VERSI; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;
  var k = kunci(q.url);
  e.respondWith(caches.open(VERSI).then(async function (c) {
    async function ambil() {
      var r = await fetch(q);
      if (r.status === 200) c.put(k, rapikan(r.clone()));
      return r;
    }
    // Pustaka besar jarang berubah: pakai simpanan dulu.
    if (k.indexOf('/js/vendor/') >= 0) return (await c.match(k)) || ambil();
    // Lainnya: ambil yang terbaru dulu, simpanan dipakai kalau offline.
    try { return await ambil(); }
    catch (err) {
      var ada = await c.match(k);
      if (ada) return ada;
      throw err;
    }
  }));
});
