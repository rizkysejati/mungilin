(function () {
  var $ = function (id) { return document.getElementById(id); };
  var sumber = null, ikon = [], nomor = 0;
  var DAFTAR = [[16, 'favicon-16.png'], [32, 'favicon-32.png'], [48, 'favicon-48.png'], [180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']];

  function buatIkon(u) {
    // gambar besar dulu lalu diperkecil bertahap supaya ikon kecil tetap tajam
    var B = Math.max(u, 512), c = document.createElement('canvas'); c.width = c.height = B;
    var x = c.getContext('2d'), r = B * $('bulat').value / 100;
    x.beginPath();
    x.moveTo(r, 0); x.arcTo(B, 0, B, B, r); x.arcTo(B, B, 0, B, r); x.arcTo(0, B, 0, 0, r); x.arcTo(0, 0, B, 0, r);
    x.clip();
    if ($('pakai-latar').checked) { x.fillStyle = $('latar').value; x.fillRect(0, 0, B, B); }
    var k = ($('mode').value === 'muat' ? Math.min : Math.max)(B / sumber.width, B / sumber.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(sumber, (B - sumber.width * k) / 2, (B - sumber.height * k) / 2, sumber.width * k, sumber.height * k);
    while (c.width > u) {
      var n = Math.max(u, Math.ceil(c.width / 2)), d = document.createElement('canvas'); d.width = d.height = n;
      var y = d.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, n, n); c = d;
    }
    return c;
  }

  // favicon.ico berisi PNG 16, 32, 48
  async function ico(daftar) {
    var data = [];
    for (var i = 0; i < daftar.length; i++) data.push(new Uint8Array(await daftar[i].blob.arrayBuffer()));
    var kepala = new DataView(new ArrayBuffer(6 + 16 * data.length)), pos = kepala.byteLength;
    kepala.setUint16(2, 1, true); kepala.setUint16(4, data.length, true);
    data.forEach(function (d, i) {
      var p = 6 + 16 * i;
      kepala.setUint8(p, daftar[i].u); kepala.setUint8(p + 1, daftar[i].u);
      kepala.setUint16(p + 4, 1, true); kepala.setUint16(p + 6, 32, true);
      kepala.setUint32(p + 8, d.length, true); kepala.setUint32(p + 12, pos, true);
      pos += d.length;
    });
    return new Blob([kepala.buffer].concat(data), { type: 'image/x-icon' });
  }

  async function tampil() {
    if (!sumber) return;
    var n = ++nomor, baru = [];
    $('nilai-bulat').textContent = $('bulat').value;
    $('unduh').disabled = true;
    try {
      for (var i = 0; i < DAFTAR.length; i++) {
        var c = buatIkon(DAFTAR[i][0]);
        baru.push({ u: DAFTAR[i][0], nama: DAFTAR[i][1], c: c, blob: await M.keFile(c, 'image/png') });
      }
    } catch (e) { return M.dialog('Gagal membuat ikon', 'Memori mungkin tidak cukup.'); }
    if (n !== nomor) return;
    ikon = baru;
    var ul = $('daftar'); ul.textContent = '';
    ikon.forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span');
      var lihat = Math.min(it.u, 96);
      it.c.style.width = it.c.style.height = lihat + 'px';
      s.textContent = it.u + ' px';
      b.type = 'button'; b.setAttribute('aria-label', 'Unduh ' + it.nama);
      b.append(it.c, s); b.onclick = function () { M.unduh(it.blob, it.nama); };
      li.append(b); ul.append(li);
    });
    $('unduh').disabled = false;
  }

  M.keFile = M.keFile || function (c, tipe) {
    return new Promise(function (ok, gagal) { c.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, tipe); });
  };

  $('kode').value = '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">';
  ['mode', 'pakai-latar', 'latar', 'bulat'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (id === 'latar') $('pakai-latar').checked = true;
      tampil();
    });
  });
  $('unduh').onclick = async function () {
    try {
      await M.muatSkrip('js/vendor/jszip.min.js');
      var zip = new window.JSZip();
      ikon.forEach(function (it) { zip.file(it.nama, it.blob); });
      zip.file('favicon.ico', await ico(ikon.slice(0, 3)));
      zip.file('kode-head.html', $('kode').value + '\n');
      M.unduh(await zip.generateAsync({ type: 'blob' }), 'mungilin-favicon.zip');
      M.konfeti($('unduh'));
    } catch (e) { M.dialog('ZIP gagal dibuat', 'Periksa koneksi, atau ketuk ikon untuk unduh satu per satu.'); }
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var s;
      try { s = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Gambar tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      var k = Math.min(1, 1024 / Math.max(s.lebar, s.tinggi));
      sumber = document.createElement('canvas');
      sumber.width = Math.max(1, Math.round(s.lebar * k)); sumber.height = Math.max(1, Math.round(s.tinggi * k));
      var x = sumber.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s.img, 0, 0, sumber.width, sumber.height);
      URL.revokeObjectURL(s.url);
      $('unggah').hidden = true; $('kerja').hidden = false;
      tampil();
    }
  });
})();
