// Penghubung antarmuka halaman kompres dengan mesin.
(function () {
  var KUNCI = 'mungilin-kompres';
  var BAWAAN = { mode: 'target', kualitas: 75, target: 200, format: 'asli', ubah: 'tidak', nilaiUbah: '', latar: '#ffffff' };
  var atur = M.simpanan.baca(KUNCI, BAWAAN);
  var $ = function (id) { return document.getElementById(id); };
  var file = null, sumber = null, urlHasil = null, nomor = 0, jeda = null, antre = Promise.resolve();

  if (!M.kompres.bisaWebP) {
    $('format').querySelector('[value="image/webp"]').remove();
    if (atur.format === 'image/webp') atur.format = 'asli';
  }

  function tampilkanAtur() {
    document.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === atur.mode); });
    document.querySelectorAll('[data-kb]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.kb === +atur.target); });
    $('blok-target').hidden = atur.mode !== 'target';
    $('blok-kualitas').hidden = atur.mode !== 'kualitas';
    if (document.activeElement !== $('target')) $('target').value = atur.target;
    $('kualitas').value = atur.kualitas;
    $('nilai-kualitas').textContent = atur.kualitas;
    $('format').value = atur.format;
    $('ubah').value = atur.ubah;
    $('nilai-ubah').hidden = atur.ubah === 'tidak';
    if (document.activeElement !== $('nilai-ubah')) $('nilai-ubah').value = atur.nilaiUbah;
    $('latar').value = atur.latar;
    var tipe = file ? M.kompres.tipeHasil(file, atur.format) : null;
    $('info-png').hidden = tipe !== 'image/png';
    $('blok-latar').hidden = !(tipe === 'image/jpeg' && /png|webp|gif|svg|avif/.test(file.type));
  }

  function ubahAtur(kunci, nilai) {
    atur[kunci] = nilai;
    M.simpanan.tulis(KUNCI, atur);
    tampilkanAtur();
    jadwalkan();
  }

  function kosongkanHasil() {
    if (urlHasil) URL.revokeObjectURL(urlHasil);
    urlHasil = null;
    $('gambar-hasil').removeAttribute('src');
    $('ukuran-hasil').textContent = '-';
    $('dimensi-hasil').textContent = '';
    $('hemat').textContent = '';
    $('unduh').removeAttribute('href');
    $('unduh').setAttribute('aria-disabled', 'true');
  }

  function sibuk(ya) {
    $('muter').hidden = !ya;
    $('progres').hidden = !ya;
  }

  function jadwalkan(rayakan) {
    if (!sumber) return;
    var n = ++nomor;
    clearTimeout(jeda);
    kosongkanHasil();
    sibuk(true);
    $('status').textContent = 'Sedang mengecilkan...';
    jeda = setTimeout(function () {
      antre = antre.then(function () { return jalankan(n, rayakan); });
    }, 250);
  }

  async function jalankan(n, rayakan) {
    var batal = function () { return n !== nomor; };
    if (batal()) return;
    try {
      if (atur.mode === 'target' && !(atur.target >= 5)) {
        sibuk(false);
        $('status').textContent = 'Isi ukuran target minimal 5 KB.';
        return;
      }
      var hasil = await M.kompres.proses(file, sumber, {
        mode: atur.mode, kualitas: +atur.kualitas,
        // x1000 supaya lolos portal yang menghitung 1 KB = 1000 maupun 1024 byte
        batasByte: atur.target * 1000,
        format: atur.format, ubah: atur.ubah, nilaiUbah: +atur.nilaiUbah, latar: atur.latar
      }, batal);
      if (!hasil) return;
      tampilkanHasil(hasil, rayakan);
    } catch (e) {
      if (batal()) return;
      sibuk(false);
      $('status').textContent = 'Belum berhasil.';
      if (e.message === 'mustahil') M.dialog('Target terlalu kecil', 'Ukuran itu tidak bisa dicapai. Naikkan target, atau pilih format JPG.');
      else M.dialog('Memori tidak cukup', 'Foto ini terlalu besar untuk perangkatmu. Coba “Ubah dimensi” atau tutup tab lain.');
    }
  }

  function tampilkanHasil(h, rayakan) {
    sibuk(false);
    urlHasil = URL.createObjectURL(h.blob);
    $('gambar-hasil').src = urlHasil;
    $('ukuran-hasil').textContent = M.formatUkuran(h.blob.size);
    $('dimensi-hasil').textContent = h.lebar + '×' + h.tinggi;
    var a = $('unduh');
    a.href = urlHasil;
    a.download = M.namaHasil(file.name, h.tipe);
    a.removeAttribute('aria-disabled');

    var catatan = [];
    if (h.dibatasi) catatan.push('Dimensi diperkecil agar muat di memori perangkat.');
    if (atur.mode === 'target' && (h.lebar < sumber.lebar)) catatan.push('Dimensi ikut diperkecil demi mencapai target.');
    if (atur.mode === 'target' && file.size <= atur.target * 1000) catatan.push('Foto aslinya sudah di bawah target, jadi file asli (masih berisi EXIF) juga lolos.');
    else if (h.blob.size >= file.size) catatan.push('Foto aslinya sudah ringkas. Turunkan kualitas atau target, atau pakai file asli.');
    $('status').textContent = catatan.join(' ') || 'Selesai ✓';
    hitungNaik(Math.min(99, Math.round((1 - h.blob.size / file.size) * 100)), nomor);
    if (rayakan && h.blob.size < file.size) M.konfeti(a);
  }

  function hitungNaik(persen, n) {
    var el = $('hemat');
    function teks(p) { return p > 0 ? 'Hemat ' + p + '%' : p < 0 ? 'Lebih besar ' + (-p) + '%' : 'Ukuran tetap'; }
    if (persen <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = teks(persen); return; }
    var mulai = performance.now();
    (function langkah(t) {
      if (n !== nomor) return;
      var k = Math.min(1, Math.max(0, (t - mulai) / 600));
      el.textContent = teks(Math.max(1, Math.round(persen * k)));
      if (k < 1) requestAnimationFrame(langkah);
    })(mulai);
  }

  async function saatFile(f) {
    var baru;
    try { baru = await M.kompres.buka(f); }
    catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak, atau formatnya tidak didukung peramban ini.'); }
    nomor++;
    if (sumber) URL.revokeObjectURL(sumber.url);
    file = f; sumber = baru;
    $('unggah').hidden = true;
    $('kerja').hidden = false;
    $('nama-file').textContent = f.name || 'foto-tempel';
    $('gambar-asli').src = baru.url;
    $('ukuran-asli').textContent = M.formatUkuran(f.size);
    $('dimensi-asli').textContent = baru.lebar + '×' + baru.tinggi;
    tampilkanAtur();
    jadwalkan(true);
    $('kerja').scrollIntoView({ block: 'start' });
  }

  document.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { ubahAtur('mode', b.dataset.mode); }; });
  document.querySelectorAll('[data-kb]').forEach(function (b) { b.onclick = function () { ubahAtur('target', +b.dataset.kb); }; });
  $('target').oninput = function () { ubahAtur('target', +this.value); };
  $('kualitas').oninput = function () { ubahAtur('kualitas', +this.value); };
  $('format').onchange = function () { ubahAtur('format', this.value); };
  $('ubah').onchange = function () {
    atur.nilaiUbah = this.value === 'sisi' ? 1920 : this.value === 'persen' ? 50 : '';
    ubahAtur('ubah', this.value);
  };
  $('nilai-ubah').oninput = function () { ubahAtur('nilaiUbah', this.value); };
  $('latar').oninput = function () { ubahAtur('latar', this.value); };
  $('reset').onclick = function () {
    atur = Object.assign({}, BAWAAN);
    M.simpanan.hapus(KUNCI);
    tampilkanAtur(); jadwalkan();
    M.toast('Pengaturan dikembalikan ke awal.');
  };

  M.pasangUnggah({ area: $('unggah'), saatFile: saatFile });
  tampilkanAtur();
})();
