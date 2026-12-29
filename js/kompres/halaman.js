// Penghubung antarmuka halaman kompres dengan mesin.
(function () {
  var KUNCI = 'mungilin-kompres';
  var BAWAAN = { mode: 'target', kualitas: 75, target: 200, minimal: 0, format: 'asli', ubah: 'tidak', nilaiUbah: '', latar: '#ffffff', hapusExif: true };
  var atur = M.simpanan.baca(KUNCI, BAWAAN);
  var $ = function (id) { return document.getElementById(id); };
  var minta = +new URLSearchParams(location.search).get('target');
  if (minta >= 5 && minta <= 50000) { atur.mode = 'target'; atur.target = Math.round(minta); }
  var MAKS = 50;
  var PARALEL = matchMedia('(pointer: coarse)').matches ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  var daftar = [], dipilih = null, nomor = 0, urutId = 0, jeda = null, antre = Promise.resolve(), urlAsli = null, rayakan = false;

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
    if (document.activeElement !== $('minimal')) $('minimal').value = atur.minimal || '';
    $('kualitas').value = atur.kualitas;
    $('nilai-kualitas').textContent = atur.kualitas;
    $('format').value = atur.format;
    $('ubah').value = atur.ubah;
    $('nilai-ubah').hidden = atur.ubah === 'tidak';
    if (document.activeElement !== $('nilai-ubah')) $('nilai-ubah').value = atur.nilaiUbah;
    $('latar').value = atur.latar;
    $('hapus-exif').checked = atur.hapusExif;
    $('info-exif').textContent = atur.hapusExif
      ? 'Lokasi GPS dan data kamera dibuang, jadi aman dibagikan.'
      : 'EXIF (termasuk lokasi bila ada) dipertahankan, hanya untuk JPG yang hasilnya tetap JPG.';
    var tipe = daftar.map(function (it) { return M.kompres.tipeHasil(it.file, atur.format); });
    $('info-png').hidden = tipe.indexOf('image/png') < 0;
    $('blok-latar').hidden = !daftar.some(function (it, i) { return tipe[i] === 'image/jpeg' && /png|webp|gif|svg|avif/.test(it.file.type); });
  }

  function ubahAtur(kunci, nilai) {
    atur[kunci] = nilai;
    M.simpanan.tulis(KUNCI, atur);
    tampilkanAtur();
    ulangSemua();
  }

  function lepasHasil(it) {
    if (it.url) URL.revokeObjectURL(it.url);
    it.url = it.hasil = null;
  }

  function ulangSemua() {
    if (!daftar.length) return;
    nomor++;
    clearTimeout(jeda);
    daftar.forEach(function (it) { lepasHasil(it); it.status = 'antre'; it.pesan = ''; gambarItem(it); });
    tampilkanPilihan();
    ringkas();
    jeda = setTimeout(jalankanAntrean, 250);
  }

  function jalankanAntrean() {
    antre = antre.then(async function () {
      var n = nomor;
      async function pekerja() {
        var it;
        while (n === nomor && (it = daftar.find(function (x) { return x.status === 'antre'; }))) await olah(it, n);
      }
      var p = [];
      for (var i = 0; i < PARALEL; i++) p.push(pekerja());
      await Promise.all(p);
      if (n === nomor) selesaiSemua();
    });
  }

  async function olah(it, n) {
    var batal = function () { return n !== nomor || daftar.indexOf(it) < 0; };
    var sumber = null;
    it.status = 'proses'; segarkan(it);
    try {
      if (atur.mode === 'target' && !(atur.target >= 5)) throw new Error('isi');
      // x1024 supaya lolos portal yang menghitung 1 KB = 1000 maupun 1024 byte
      var minByte = atur.mode === 'target' ? (atur.minimal || 0) * 1024 : 0;
      if (minByte && minByte > atur.target * 1000) throw new Error('rentang');
      try { sumber = await M.kompres.buka(it.file); } catch (e) { throw new Error('rusak'); }
      it.lebar = sumber.lebar; it.tinggi = sumber.tinggi;
      // HEIC tidak bisa ditampilkan peramban, pakai versi JPG untuk pembanding
      if (sumber.tampil && !it.tampil) { it.tampil = sumber.tampil; if (it === dipilih) pilihItem(it); }
      if (!it.mini) it.mini = miniatur(sumber);

      var format = it.format || atur.format;
      var exif = atur.hapusExif || M.kompres.tipeHasil(it.file, format) !== 'image/jpeg'
        ? null : await M.metadata.ambilExif(it.file);
      // x1000 supaya lolos portal yang menghitung 1 KB = 1000 maupun 1024 byte
      var batas = atur.target * 1000 - (exif ? exif.length : 0);
      var h = await M.kompres.proses(it.file, sumber, {
        mode: atur.mode, kualitas: +atur.kualitas, batasByte: batas,
        format: format, ubah: atur.ubah, nilaiUbah: +atur.nilaiUbah, latar: atur.latar
      }, batal);
      if (!h || batal()) return;
      if (exif) h.blob = M.metadata.tempelExif(h.blob, exif);
      if (h.blob.size < minByte && h.tipe === 'image/jpeg') { h.blob = await M.metadata.tambahIsi(h.blob, minByte); h.ditambah = true; }
      h.kurang = h.blob.size < minByte;
      pasangHasil(it, h);
      it.bersih = await calonAsli(it, h);
    } catch (e) {
      if (batal()) return;
      it.status = 'gagal';
      it.pesan = e.message === 'mustahil' ? 'Target terlalu kecil. Naikkan target atau pilih JPG.'
        : e.message === 'rentang' ? 'Ukuran minimal harus lebih kecil dari maksimal.'
        : e.message === 'isi' ? 'Isi ukuran target minimal 5 KB.'
        : e.message === 'rusak' ? 'Foto tidak bisa dibuka (rusak atau tidak didukung).'
        : 'Memori tidak cukup. Coba “Ubah dimensi” atau tutup tab lain.';
    } finally {
      if (sumber) { URL.revokeObjectURL(sumber.url); sumber.img.removeAttribute('src'); }
    }
    if (!batal()) segarkan(it);
  }

  // Hasil membengkak? Siapkan file asli yang hanya dibuang metadatanya.
  async function calonAsli(it, h) {
    if (h.blob.size < it.file.size || h.tipe !== it.file.type || atur.ubah !== 'tidak' || !M.metadata.bisaBersihkan(it.file.type)) return null;
    try {
      var b = atur.hapusExif ? await M.metadata.bersihkan(it.file) : it.file;
      if (b.size >= h.blob.size) return null;
      if (atur.mode === 'target' && (b.size > atur.target * 1000 || b.size < (atur.minimal || 0) * 1024)) return null;
      return b;
    } catch (e) { return null; }
  }

  function pasangHasil(it, h) {
    lepasHasil(it);
    it.hasil = h;
    it.url = URL.createObjectURL(h.blob);
    it.status = 'selesai';
  }

  function miniatur(sumber) {
    var s = 96 / Math.max(sumber.lebar, sumber.tinggi), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sumber.lebar * s));
    c.height = Math.max(1, Math.round(sumber.tinggi * s));
    c.getContext('2d').drawImage(sumber.img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }

  function persen(a, b) { return Math.min(99, Math.round((1 - b / a) * 100)); }
  function teksHemat(p) { return p > 0 ? 'Hemat ' + p + '%' : p < 0 ? 'Lebih besar ' + (-p) + '%' : 'Ukuran tetap'; }
  function namaUnduh(it) { return M.namaHasil(it.file.name, it.hasil.tipe); }

  function gambarItem(it) {
    var li = it.li;
    li.className = it === dipilih ? 'dipilih' : '';
    li.textContent = '';
    var pilih = document.createElement('button');
    pilih.type = 'button'; pilih.className = 'pilih';
    var g = document.createElement(it.mini ? 'img' : 'i');
    if (it.mini) { g.src = it.mini; g.alt = ''; } else g.className = 'kosong';
    var t = document.createElement('span'), nama = document.createElement('b'), info = document.createElement('span');
    t.className = 'teks-item';
    nama.textContent = it.file.name || 'foto-tempel';
    info.textContent = it.status === 'selesai' ? M.formatUkuran(it.hasil.blob.size) + ' ✓'
      : it.status === 'gagal' ? 'Gagal' : it.status === 'proses' ? 'Diproses…' : 'Antre';
    pilih.title = nama.textContent;
    t.append(nama, info);
    pilih.append(g, t);
    pilih.onclick = function () { pilihItem(it); };
    li.append(pilih);
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'ikon'; x.textContent = '×';
    x.setAttribute('aria-label', 'Hapus ' + nama.textContent + ' dari daftar');
    x.onclick = function () { hapusItem(it); };
    li.append(x);
  }

  function segarkan(it) {
    gambarItem(it);
    if (it === dipilih) tampilkanPilihan();
    ringkas();
  }

  function pilihItem(it) {
    var lama = dipilih;
    dipilih = it;
    if (urlAsli) URL.revokeObjectURL(urlAsli);
    urlAsli = URL.createObjectURL(it.tampil || it.file);
    $('gambar-asli').src = urlAsli;
    if (lama && lama !== it && daftar.indexOf(lama) >= 0) gambarItem(lama);
    gambarItem(it);
    tampilkanPilihan();
  }

  function tampilkanPilihan() {
    var it = dipilih;
    if (!it) return;
    var ada = it.status === 'selesai';
    $('nama-file').textContent = it.file.name || 'foto-tempel';
    $('ukuran-asli').textContent = M.formatUkuran(it.file.size);
    $('dimensi-asli').textContent = it.lebar ? it.lebar + '×' + it.tinggi : '';
    $('ukuran-hasil').textContent = ada ? M.formatUkuran(it.hasil.blob.size) : '-';
    $('dimensi-hasil').textContent = ada ? it.hasil.lebar + '×' + it.hasil.tinggi : '';
    $('muter').hidden = it.status === 'selesai' || it.status === 'gagal';
    var a = $('unduh');
    if (ada) {
      $('gambar-hasil').src = it.url;
      a.href = it.url; a.download = namaUnduh(it); a.removeAttribute('aria-disabled');
    } else {
      $('gambar-hasil').removeAttribute('src');
      a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true');
    }
    $('pakai-asli').textContent = atur.hapusExif ? 'Pakai file asli, hapus EXIF saja' : 'Pakai file asli';
    $('pakai-asli').hidden = !(ada && it.bersih && !it.hasil.asli);
    $('hemat').textContent = ada ? teksHemat(persen(it.file.size, it.hasil.blob.size)) : '';

    // PNG terpaksa dikecilkan? Tawarkan WebP (mendukung transparan), hanya untuk foto ini.
    var saran = ada && atur.mode === 'target' && it.hasil.tipe === 'image/png' &&
      it.hasil.lebar < it.lebar && M.kompres.bisaWebP && !it.hasil.asli;
    $('coba-webp').hidden = !(saran || it.format);
    $('coba-webp').textContent = it.format ? 'Kembalikan format semula' : 'Coba WebP, dimensi lebih utuh';

    var c = [];
    if (it.status === 'gagal') c.push(it.pesan);
    else if (!ada) c.push('Sedang mengecilkan...');
    else if (it.hasil.asli) c.push(atur.hapusExif ? 'Memakai file asli tanpa kompres ulang, EXIF sudah dibuang.' : 'Memakai file asli apa adanya.');
    else {
      if (it.hasil.dibatasi) c.push('Dimensi diperkecil agar muat di memori perangkat.');
      if (atur.mode === 'target' && it.hasil.lebar < it.lebar) c.push('Dimensi ikut diperkecil demi mencapai target.');
      if (ada && it.hasil.ditambah) c.push('Ditambah data kosong supaya mencapai ukuran minimal. Tampilan foto tidak berubah.');
      if (ada && it.hasil.kurang) c.push('Masih di bawah ukuran minimal. Pilih format JPG.');
      if (it.bersih) c.push('Hasilnya lebih besar dari asli. Pakai tombol di bawah supaya tidak membengkak.');
      else if (it.hasil.blob.size >= it.file.size) c.push('Foto aslinya sudah ringkas. Turunkan kualitas atau target.');
    }
    if (saran) c.push('WebP biasanya bisa lebih besar dimensinya, tetapi sebagian portal tidak menerima WebP.');
    if (ada && it.format) c.push('Foto ini disimpan sebagai WebP. Pastikan tujuan unggahmu menerimanya.');
    $('status').textContent = c.join(' ') || 'Selesai ✓';
    if (it.lebar) M.banding.ukuran(it.lebar, it.tinggi);
  }

  function ringkas() {
    $('blok-daftar').hidden = daftar.length < 2;
    var jadi = daftar.filter(function (x) { return x.status === 'selesai'; });
    var gagal = daftar.filter(function (x) { return x.status === 'gagal'; }).length;
    var awal = 0, akhir = 0;
    jadi.forEach(function (x) { awal += x.file.size; akhir += x.hasil.blob.size; });
    $('ringkasan').textContent = jadi.length + ' dari ' + daftar.length + ' file selesai' +
      (gagal ? ', ' + gagal + ' gagal' : '') +
      (jadi.length ? ' · ' + M.formatUkuran(awal) + ' → ' + M.formatUkuran(akhir) + ' · ' +
        (akhir < awal ? 'hemat ' + M.formatUkuran(awal - akhir) + ' (' + persen(awal, akhir) + '%)' : 'belum ada penghematan') : '');
    $('unduh-zip').disabled = !jadi.length || daftar.some(function (x) { return x.status === 'antre' || x.status === 'proses'; });
  }

  function selesaiSemua() {
    ringkas();
    if (rayakan && daftar.some(function (x) { return x.status === 'selesai' && x.hasil.blob.size < x.file.size; })) {
      M.konfeti(daftar.length > 1 ? $('unduh-zip') : $('unduh'));
    }
    rayakan = false;
  }

  function saatFile(files) {
    var sisa = MAKS - daftar.length;
    if (files.length > sisa) M.dialog('Terlalu banyak', 'Maksimal ' + MAKS + ' foto sekali proses. Sisanya dilewati.');
    var baru = files.slice(0, Math.max(0, sisa)).map(function (f) {
      var it = { id: ++urutId, file: f, status: 'antre', li: document.createElement('li') };
      daftar.push(it);
      $('daftar').appendChild(it.li);
      gambarItem(it);
      return it;
    });
    if (!baru.length) return;
    $('unggah').hidden = true;
    $('kerja').hidden = false;
    rayakan = true;
    tampilkanAtur();
    if (!dipilih) pilihItem(baru[0]);
    ringkas();
    jalankanAntrean();
    $('kerja').scrollIntoView({ block: 'start' });
  }

  function hapusItem(it) {
    lepasHasil(it);
    it.li.remove();
    daftar.splice(daftar.indexOf(it), 1);
    if (!daftar.length) return kosongkan();
    if (dipilih === it) { dipilih = null; pilihItem(daftar[0]); }
    tampilkanAtur();
    ringkas();
  }

  function kosongkan() {
    nomor++;
    clearTimeout(jeda);
    daftar.forEach(lepasHasil);
    daftar = []; dipilih = null;
    $('daftar').textContent = '';
    if (urlAsli) URL.revokeObjectURL(urlAsli);
    urlAsli = null;
    $('gambar-asli').removeAttribute('src');
    $('gambar-hasil').removeAttribute('src');
    $('kerja').hidden = true;
    $('unggah').hidden = false;
  }

  var muatZip = null;
  async function unduhZip() {
    var tombol = $('unduh-zip');
    tombol.disabled = true; tombol.textContent = 'Menyusun ZIP...';
    try {
      muatZip = muatZip || new Promise(function (ok, gagal) {
        var s = document.createElement('script');
        s.src = M.akar + 'js/vendor/jszip.min.js'; s.onload = ok;
        s.onerror = function () { muatZip = null; s.remove(); gagal(new Error('muat')); };
        document.head.appendChild(s);
      });
      await muatZip;
      var zip = new window.JSZip(), dipakai = {};
      daftar.filter(function (x) { return x.status === 'selesai'; }).forEach(function (it) {
        var nama = namaUnduh(it), k = 2;
        while (dipakai[nama.toLowerCase()]) nama = namaUnduh(it).replace(/(\.\w+)$/, '-' + (k++) + '$1');
        dipakai[nama.toLowerCase()] = true;
        zip.file(nama, it.hasil.blob);
      });
      // foto sudah terkompresi, cukup disimpan tanpa kompres ulang
      var isi = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(isi); a.download = 'mungilin-hasil.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    } catch (e) {
      M.dialog('ZIP gagal dibuat', 'Periksa koneksi atau unduh satu per satu dari daftar.');
    }
    tombol.textContent = 'Unduh semua (ZIP)';
    ringkas();
  }

  document.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { ubahAtur('mode', b.dataset.mode); }; });
  document.querySelectorAll('[data-kb]').forEach(function (b) { b.onclick = function () { ubahAtur('target', +b.dataset.kb); }; });
  $('target').oninput = function () { ubahAtur('target', +this.value); };
  $('minimal').oninput = function () { ubahAtur('minimal', Math.max(0, +this.value || 0)); };
  $('kualitas').oninput = function () { ubahAtur('kualitas', +this.value); };
  $('format').onchange = function () {
    daftar.forEach(function (it) { delete it.format; });
    ubahAtur('format', this.value);
  };
  $('coba-webp').onclick = function () {
    var it = dipilih;
    if (it.format) delete it.format; else it.format = 'image/webp';
    lepasHasil(it);
    it.bersih = null; it.status = 'antre'; it.pesan = '';
    segarkan(it);
    jalankanAntrean();
  };
  $('ubah').onchange = function () {
    atur.nilaiUbah = this.value === 'sisi' ? 1920 : this.value === 'persen' ? 50 : '';
    ubahAtur('ubah', this.value);
  };
  $('nilai-ubah').oninput = function () { ubahAtur('nilaiUbah', this.value); };
  $('latar').oninput = function () { ubahAtur('latar', this.value); };
  $('hapus-exif').onchange = function () { ubahAtur('hapusExif', this.checked); };
  $('reset').onclick = function () {
    daftar.forEach(function (it) { delete it.format; });
    atur = Object.assign({}, BAWAAN);
    M.simpanan.hapus(KUNCI);
    tampilkanAtur(); ulangSemua();
    M.toast('Pengaturan dikembalikan ke awal.');
  };
  $('pakai-asli').onclick = function () {
    var it = dipilih;
    pasangHasil(it, { blob: it.bersih, tipe: it.file.type, lebar: it.lebar, tinggi: it.tinggi, asli: true });
    segarkan(it);
  };
  $('unduh-zip').onclick = unduhZip;
  $('kosongkan').onclick = kosongkan;

  M.pasangUnggah({ area: $('unggah'), saatFile: saatFile });
  tampilkanAtur();
})();
