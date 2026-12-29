// Pencarian alat: Ctrl+K (atau Cmd+K), bisa juga lewat tombol di menu.
(function () {
  var akar = document.currentScript.src.replace(/js\/ui\/cari\.js.*$/, '');
  // [nama, alamat, kata bantu]
  var ALAT = [
    ['Kompres foto', 'index.html', 'kecilkan ukuran kb mb 100 200 jpg'],
    ['Ubah ukuran', 'pages/ubah-ukuran.html', 'resize dimensi piksel persen'],
    ['Ubah format', 'pages/ubah-format.html', 'convert konversi jpg png webp heic iphone svg'],
    ['Potong & putar', 'pages/potong.html', 'crop rotate balik rasio'],
    ['Pas foto', 'pages/pas-foto.html', '2x3 3x4 4x6 cetak latar merah biru'],
    ['Watermark', 'pages/watermark.html', 'tanda air logo teks hak cipta'],
    ['Foto ke PDF', 'pages/foto-ke-pdf.html', 'gabung dokumen jpg'],
    ['PDF ke foto', 'pages/pdf-ke-foto.html', 'jpg png halaman'],
    ['Kompres PDF', 'pages/kompres-pdf.html', 'kecilkan scan'],
    ['Lihat & hapus EXIF', 'pages/lihat-exif.html', 'metadata lokasi gps kamera'],
    ['Palet warna', 'pages/palet-warna.html', 'hex warna dominan'],
    ['Favicon & ikon', 'pages/favicon.html', 'ico aplikasi logo'],
    ['Gabung & pisah PDF', 'pages/gabung-pisah-pdf.html', 'gabung merge split pisah halaman dokumen'],
    ['Sensor & buram', 'pages/sensor-foto.html', 'sensor blur buram mosaik tutup nik ktp wajah plat'],
    ['Tanda tangan transparan', 'pages/tanda-tangan.html', 'ttd tanda tangan signature png transparan hapus latar kertas'],
    ['Watermark KTP', 'pages/watermark.html?preset=ktp', 'salinan dokumen identitas kk ijazah'],
    ['Bantuan', 'pages/bantuan.html', 'faq tanya'],
    ['Tentang', 'pages/tentang.html', 'pembuat lisensi'],
    ['Privasi', 'pages/privasi.html', 'data keamanan']
  ];
  var d, masuk, daftar, hasil = [], pilih = 0;

  function saring() {
    var kata = masuk.value.toLowerCase().split(/\s+/).filter(Boolean);
    hasil = ALAT.filter(function (a) {
      var t = (a[0] + ' ' + a[2]).toLowerCase();
      return kata.every(function (k) { return t.indexOf(k) >= 0; });
    });
    pilih = 0;
    daftar.textContent = '';
    hasil.forEach(function (a) {
      var li = document.createElement('li'), l = document.createElement('a');
      l.href = akar + a[1]; l.textContent = a[0];
      li.append(l); daftar.append(li);
    });
    if (!hasil.length) { var li = document.createElement('li'); li.textContent = 'Tidak ada alat yang cocok'; li.className = 'redup'; daftar.append(li); }
    tandai();
  }
  function tandai() {
    daftar.querySelectorAll('a').forEach(function (l, i) {
      l.classList.toggle('pilih', i === pilih);
      if (i === pilih) l.scrollIntoView({ block: 'nearest' });
    });
  }

  function buka() {
    if (d && d.open) return;
    d = document.createElement('dialog'); d.className = 'cari'; d.setAttribute('aria-label', 'Cari alat');
    masuk = document.createElement('input'); masuk.type = 'search'; masuk.placeholder = 'Cari alat…';
    masuk.setAttribute('aria-label', 'Cari alat');
    daftar = document.createElement('ul');
    var tutup = document.createElement('button'); tutup.type = 'button'; tutup.className = 'tombol kedua'; tutup.textContent = 'Tutup';
    tutup.onclick = function () { d.close(); };
    masuk.oninput = saring;
    masuk.onkeydown = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); d.close(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (hasil.length) pilih = (pilih + (e.key === 'ArrowDown' ? 1 : hasil.length - 1)) % hasil.length;
        tandai();
      } else if (e.key === 'Enter' && hasil[pilih]) { e.preventDefault(); location.href = akar + hasil[pilih][1]; }
    };
    d.onclick = function (e) { if (e.target === d) d.close(); };
    d.onclose = function () { d.remove(); };
    d.append(masuk, daftar, tutup); document.body.append(d);
    saring(); d.showModal(); masuk.focus();
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); buka(); }
  });
  var nav = document.querySelector('.atas nav');
  if (nav) {
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'tombol-tema'; t.textContent = '⌕';
    t.setAttribute('aria-label', 'Cari alat (Ctrl+K)'); t.title = 'Cari alat (Ctrl+K)';
    t.onclick = buka;
    nav.insertBefore(t, nav.querySelector('[data-tema]'));
  }
})();
