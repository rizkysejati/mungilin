(function () {
  var $ = function (id) { return document.getElementById(id); };
  var daftar = [], sibuk = false, antre = Promise.resolve();

  function alasanTolak(f) {
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name || '')) return 'bukan PDF';
    if (f.size > 60 * 1048576) return 'lebih dari 60 MB';
    return null;
  }

  function gambar() {
    var ol = $('daftar'); ol.textContent = '';
    var pisah = $('mode').value === 'pisah';
    daftar.forEach(function (it, i) {
      var li = document.createElement('li'), g = document.createElement('i');
      g.className = 'kosong';
      var t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = it.nama;
      s.textContent = it.jumlah + ' halaman · ' + M.formatUkuran(it.ukuran) + (pisah && i > 0 ? ' · tidak dipakai' : '');
      t.append(b, s); li.append(g, t);
      [['↑', 'Naikkan', -1], ['↓', 'Turunkan', 1], ['×', 'Hapus', 0]].forEach(function (a) {
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'ikon'; x.textContent = a[0];
        x.setAttribute('aria-label', a[1] + ' ' + it.nama);
        x.disabled = sibuk || (a[2] === -1 && i === 0) || (a[2] === 1 && i === daftar.length - 1);
        x.onclick = function () {
          daftar.splice(i, 1);
          if (a[2]) daftar.splice(i + a[2], 0, it);
          $('status').textContent = '';
          if (!daftar.length) kosongkan(); else gambar();
        };
        li.append(x);
      });
      ol.append(li);
    });
    $('buat').disabled = sibuk || !daftar.length;
    $('buat').textContent = pisah ? 'Ambil halaman' : 'Gabungkan';
    $('blok-pisah').hidden = !pisah;
  }

  function kosongkan() { daftar = []; gambar(); $('status').textContent = ''; $('kerja').hidden = true; $('unggah').hidden = false; }

  // "1-3, 5" -> [0,1,2,4]; kosong = semua halaman
  function baca(teks, jumlah) {
    if (!teks.trim()) return Array.from({ length: jumlah }, function (_, i) { return i; });
    var hasil = [];
    teks.split(',').forEach(function (bagian) {
      var m = bagian.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) throw new Error('rentang');
      var a = +m[1], b = +(m[2] || m[1]);
      if (a < 1 || b > jumlah || a > b) throw new Error('rentang');
      for (var i = a; i <= b; i++) hasil.push(i - 1);
    });
    return hasil;
  }

  async function salin(sumber, nomor) {
    var baru = await window.PDFLib.PDFDocument.create();
    (await baru.copyPages(sumber, nomor)).forEach(function (h) { baru.addPage(h); });
    return new Blob([await baru.save()], { type: 'application/pdf' });
  }

  $('buat').onclick = async function () {
    if (sibuk || !daftar.length) return;
    sibuk = true; gambar();
    $('status').textContent = 'Memproses...';
    try {
      var urut = daftar.slice(), dasar = urut[0].nama.replace(/\.pdf$/i, ''), hasil, nama;
      if ($('mode').value === 'gabung') {
        if (urut.length < 2) throw new Error('satu');
        var gab = await window.PDFLib.PDFDocument.create();
        for (var i = 0; i < urut.length; i++) {
          (await gab.copyPages(urut[i].doc, urut[i].doc.getPageIndices())).forEach(function (h) { gab.addPage(h); });
        }
        hasil = new Blob([await gab.save()], { type: 'application/pdf' }); nama = 'mungilin-gabungan.pdf';
      } else {
        var nomor = baca($('halaman').value, urut[0].jumlah);
        if ($('satuan').checked) {
          await M.muatSkrip('js/vendor/jszip.min.js');
          var zip = new window.JSZip();
          for (var k = 0; k < nomor.length; k++) zip.file(dasar + '-hal-' + (nomor[k] + 1) + '.pdf', await salin(urut[0].doc, [nomor[k]]));
          hasil = await zip.generateAsync({ type: 'blob' }); nama = dasar + '-per-halaman.zip';
        } else { hasil = await salin(urut[0].doc, nomor); nama = dasar + '-halaman.pdf'; }
      }
      M.unduh(hasil, nama);
      $('status').textContent = 'Jadi: ' + M.formatUkuran(hasil.size) + ' ✓';
      M.konfeti($('buat'));
    } catch (e) {
      $('status').textContent = '';
      M.dialog(e.message === 'rentang' || e.message === 'satu' ? 'Periksa lagi' : 'Gagal diproses',
        e.message === 'rentang' ? 'Tulis halaman seperti 1-3, 5 dan jangan melebihi ' + daftar[0].jumlah + '.'
        : e.message === 'satu' ? 'Tambahkan minimal dua PDF untuk digabung.' : 'Salah satu PDF tidak bisa diproses.');
    }
    sibuk = false; gambar();
  };
  $('kosongkan').onclick = kosongkan;
  $('mode').onchange = function () { $('status').textContent = ''; gambar(); };

  M.pasangUnggah({
    area: $('unggah'),
    alasanTolak: alasanTolak,
    saatFile: function (files) {
      antre = antre.then(async function () {
        try { await M.muatSkrip('js/vendor/pdf-lib.min.js'); }
        catch (e) { return M.dialog('Pustaka PDF gagal dimuat', 'Periksa koneksi lalu coba lagi.'); }
        var gagal = [];
        for (var i = 0; i < files.length && daftar.length < 30; i++) {
          try {
            var doc = await window.PDFLib.PDFDocument.load(await files[i].arrayBuffer());
            daftar.push({ nama: files[i].name || 'dokumen.pdf', ukuran: files[i].size, doc: doc, jumlah: doc.getPageCount() });
          } catch (e) { gagal.push(files[i].name || 'file'); }
        }
        if (gagal.length) M.dialog('Sebagian file dilewati', gagal.join(', ') + ' rusak atau dikunci kata sandi.');
        if (daftar.length) { $('unggah').hidden = true; $('kerja').hidden = false; $('status').textContent = ''; gambar(); }
      });
    }
  });
})();
