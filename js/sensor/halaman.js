(function () {
  var $ = function (id) { return document.getElementById(id); };
  var asli = null, file = null, kotak = [], baru = null, v = $('kanvas');

  // Kotak disimpan dalam piksel foto asli: {x, y, w, h, jenis}
  function tutup(x, k) {
    var kx = Math.round(Math.min(k.x, k.x + k.w)), ky = Math.round(Math.min(k.y, k.y + k.h));
    var kw = Math.round(Math.abs(k.w)), kh = Math.round(Math.abs(k.h));
    if (kw < 1 || kh < 1) return;
    if (k.jenis === 'hitam') { x.fillStyle = '#000'; x.fillRect(kx, ky, kw, kh); return; }
    // mosaik dan buram: perkecil habis-habisan lalu besarkan lagi
    var blok = Math.max(12, Math.round(Math.max(kw, kh) / 10));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(kw / blok)); c.height = Math.max(1, Math.round(kh / blok));
    var y = c.getContext('2d'); y.imageSmoothingQuality = 'high';
    y.drawImage(asli, kx, ky, kw, kh, 0, 0, c.width, c.height);
    x.save();
    x.imageSmoothingEnabled = k.jenis === 'buram'; x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, c.width, c.height, kx, ky, kw, kh);
    x.restore();
  }

  function gambar() {
    var x = v.getContext('2d');
    x.drawImage(asli, 0, 0);
    kotak.forEach(function (k) { tutup(x, k); });
    if (baru) {
      tutup(x, baru);
      x.strokeStyle = '#5B4FE0'; x.lineWidth = Math.max(2, v.width / 300); x.strokeRect(baru.x, baru.y, baru.w, baru.h);
    }
    $('urung').disabled = $('bersih').disabled = !kotak.length;
    $('status').textContent = kotak.length ? kotak.length + ' bagian ditutup' : 'Seret di atas bagian yang mau ditutup.';
  }

  function titik(e) {
    var r = v.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(v.width, (e.clientX - r.left) * v.width / r.width)),
      y: Math.max(0, Math.min(v.height, (e.clientY - r.top) * v.height / r.height))
    };
  }
  v.addEventListener('pointerdown', function (e) {
    e.preventDefault(); v.setPointerCapture(e.pointerId); v.focus();
    var p = titik(e); baru = { x: p.x, y: p.y, w: 0, h: 0, jenis: $('jenis').value };
  });
  v.addEventListener('pointermove', function (e) {
    if (!baru) return;
    var p = titik(e); baru.w = p.x - baru.x; baru.h = p.y - baru.y; gambar();
  });
  function lepas() {
    if (!baru) return;
    if (Math.abs(baru.w) > 4 && Math.abs(baru.h) > 4) kotak.push(baru);
    baru = null; gambar();
  }
  v.addEventListener('pointerup', lepas);
  v.addEventListener('pointercancel', function () { baru = null; gambar(); });
  v.addEventListener('keydown', function (e) {
    var a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], k = kotak[kotak.length - 1];
    if (!a || !k) return;
    e.preventDefault();
    var l = Math.max(1, v.width / 100);
    if (e.shiftKey) { k.w = Math.max(l, Math.abs(k.w) + a[0] * l); k.h = Math.max(l, Math.abs(k.h) + a[1] * l); }
    else { k.x += a[0] * l; k.y += a[1] * l; }
    gambar();
  });

  $('tambah').onclick = function () {
    kotak.push({ x: v.width * 0.3, y: v.height * 0.45, w: v.width * 0.4, h: v.height * 0.1, jenis: $('jenis').value });
    gambar(); v.focus();
  };
  $('urung').onclick = function () { kotak.pop(); gambar(); };
  $('bersih').onclick = function () { kotak = []; gambar(); };

  $('unduh').onclick = function () {
    if (!kotak.length) return M.dialog('Belum ada yang ditutup', 'Seret di atas foto untuk membuat kotak sensor dulu.');
    var tipe = M.kompres.tipeHasil(file, 'asli');
    v.toBlob(function (b) {
      if (!b) return M.dialog('Gagal menyimpan', 'Memori tidak cukup.');
      M.unduh(b, M.namaHasil(file.name, tipe, 'sensor')); M.konfeti($('unduh'));
    }, tipe, 0.92);
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var s;
      try { s = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      var k = Math.min(1, Math.sqrt(16000000 / (s.lebar * s.tinggi)));
      asli = document.createElement('canvas'); asli.width = Math.round(s.lebar * k); asli.height = Math.round(s.tinggi * k);
      var x = asli.getContext('2d');
      if (M.kompres.tipeHasil(files[0], 'asli') === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, asli.width, asli.height); }
      x.drawImage(s.img, 0, 0, asli.width, asli.height);
      URL.revokeObjectURL(s.url);
      file = files[0]; kotak = []; baru = null;
      v.width = asli.width; v.height = asli.height;
      $('unggah').hidden = true; $('kerja').hidden = false;
      gambar();
    }
  });
})();
