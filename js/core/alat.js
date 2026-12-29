// Kerangka bersama halaman alat: daftar file, proses otomatis, unduh, ZIP.
M.halamanAlat = function (opsi) {
  var $ = function (id) { return document.getElementById(id); };
  var daftar = [], nomor = 0, jeda = null, antre = Promise.resolve(), MAKS = 50;

  function ulang() {
    nomor++;
    clearTimeout(jeda);
    daftar.forEach(function (it) { lepas(it); it.status = 'antre'; gambar(it); });
    ringkas();
    jeda = setTimeout(jalankan, 300);
  }

  function jalankan() {
    antre = antre.then(async function () {
      var n = nomor, it;
      while (n === nomor && (it = daftar.find(function (x) { return x.status === 'antre'; }))) {
        it.status = 'proses'; gambar(it);
        try {
          var h = await opsi.proses(it.file);
          if (n !== nomor || daftar.indexOf(it) < 0) continue;
          it.hasil = h; it.url = URL.createObjectURL(h.blob); it.status = 'selesai';
        } catch (e) {
          if (n !== nomor) continue;
          it.status = 'gagal';
          it.pesan = e.message === 'memori' ? 'Gagal: memori tidak cukup' : e.message === 'isi' ? 'Lengkapi pengaturan dulu (tulisan atau logo)' : 'Gagal: foto tidak bisa dibuka';
        }
        gambar(it); ringkas();
      }
    });
  }

  function lepas(it) { if (it.url) URL.revokeObjectURL(it.url); it.url = it.hasil = null; }
  function nama(it) { return M.namaHasil(it.file.name, it.hasil.tipe, opsi.akhiran); }

  function gambar(it) {
    var li = it.li;
    li.textContent = '';
    if (it.url) { var g = document.createElement('img'); g.src = it.url; g.alt = ''; li.append(g); }
    else { var k = document.createElement('i'); k.className = 'kosong'; li.append(k); }
    var t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = it.file.name || 'foto-tempel';
    s.textContent = it.status === 'selesai'
      ? it.hasil.lebar + '×' + it.hasil.tinggi + ' · ' + M.formatUkuran(it.hasil.blob.size) + ' ✓'
      : it.status === 'gagal' ? it.pesan : it.status === 'proses' ? 'Diproses…' : 'Antre';
    t.append(b, s); li.append(t);
    if (it.url) {
      var a = document.createElement('a');
      a.className = 'tombol'; a.href = it.url; a.download = nama(it); a.textContent = 'Unduh';
      li.append(a);
    }
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'ikon'; x.textContent = '×';
    x.setAttribute('aria-label', 'Hapus ' + b.textContent);
    x.onclick = function () {
      lepas(it); li.remove(); daftar.splice(daftar.indexOf(it), 1);
      if (!daftar.length) kosongkan(); else ringkas();
    };
    li.append(x);
  }

  function ringkas() {
    var jadi = daftar.filter(function (x) { return x.status === 'selesai'; }).length;
    $('ringkasan').textContent = jadi + ' dari ' + daftar.length + ' file selesai';
    $('unduh-zip').hidden = daftar.length < 2;
    $('unduh-zip').disabled = !jadi || daftar.some(function (x) { return x.status === 'antre' || x.status === 'proses'; });
  }

  function kosongkan() {
    nomor++; clearTimeout(jeda);
    daftar.forEach(lepas); daftar = [];
    $('daftar').textContent = '';
    $('kerja').hidden = true; $('unggah').hidden = false;
  }

  function muatZip() {
    if (window.JSZip) return Promise.resolve();
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script');
      s.src = M.akar + 'js/vendor/jszip.min.js'; s.onload = ok;
      s.onerror = function () { s.remove(); gagal(new Error('muat')); };
      document.head.appendChild(s);
    });
  }

  $('unduh-zip').onclick = async function () {
    try {
      await muatZip();
      var zip = new window.JSZip(), pakai = {};
      daftar.filter(function (x) { return x.status === 'selesai'; }).forEach(function (it) {
        var n = nama(it), k = 2;
        while (pakai[n.toLowerCase()]) n = nama(it).replace(/(\.\w+)$/, '-' + (k++) + '$1');
        pakai[n.toLowerCase()] = true;
        zip.file(n, it.hasil.blob);
      });
      var isi = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(isi); a.download = 'mungilin-' + opsi.akhiran + '.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    } catch (e) { M.dialog('ZIP gagal dibuat', 'Periksa koneksi atau unduh satu per satu.'); }
  };
  $('kosongkan').onclick = kosongkan;

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: function (files) {
      var sisa = MAKS - daftar.length;
      if (files.length > sisa) M.dialog('Terlalu banyak', 'Maksimal ' + MAKS + ' foto. Sisanya dilewati.');
      files.slice(0, Math.max(0, sisa)).forEach(function (f) {
        var it = { file: f, status: 'antre', li: document.createElement('li') };
        daftar.push(it); $('daftar').appendChild(it.li); gambar(it);
      });
      if (!daftar.length) return;
      $('unggah').hidden = true; $('kerja').hidden = false;
      ringkas(); jalankan();
    }
  });
  return { ulang: ulang };
};

// Gambar foto ke kanvas ukuran tertentu lalu jadikan file.
M.keFile = function (c, tipe, mutu) {
  return new Promise(function (ok, gagal) {
    c.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, tipe, mutu);
  });
};
