(function () {
  var $ = function (id) { return document.getElementById(id); };
  // piksel pada 300 dpi
  var UKURAN = { '2x3': [236, 354], '3x4': [354, 472], '4x6': [472, 709] };
  var KERTAS = { '4r': [1205, 1795], a4: [2480, 3508] };
  var asli = null, data = null, hasil = document.createElement('canvas'), nama = 'foto';
  var geserX = 0.5, geserY = 0.5, tarik = null, topeng = null, tunda = null;

  // Tandai latar: menyebar dari tepi atas dan samping ke piksel yang warnanya mirip.
  function hapusLatar() {
    var w = asli.width, h = asli.height, d = data.data;
    var out = new ImageData(new Uint8ClampedArray(d), w, h), warna = $('latar').value;
    if (!warna) return out;
    var tol = +$('toleransi').value, batas = 3 * tol * tol;
    var ref = [0, 0, 0], n = 0, s = Math.max(4, Math.round(w / 20));
    [0, w - s].forEach(function (x0) {
      for (var y = 0; y < s; y++) for (var x = x0; x < x0 + s; x++) {
        var i = (y * w + x) * 4; ref[0] += d[i]; ref[1] += d[i + 1]; ref[2] += d[i + 2]; n++;
      }
    });
    ref = ref.map(function (v) { return v / n; });
    var m = new Uint8Array(w * h), antre = new Int32Array(w * h), kepala = 0, ekor = 0;
    function coba(p) {
      if (m[p]) return;
      var i = p * 4, a = d[i] - ref[0], b = d[i + 1] - ref[1], c = d[i + 2] - ref[2];
      if (a * a + b * b + c * c > batas) return;
      m[p] = 1; antre[ekor++] = p;
    }
    for (var x = 0; x < w; x++) coba(x);
    for (var y = 0; y < h * 0.8; y++) { coba(y * w); coba(y * w + w - 1); }
    while (kepala < ekor) {
      var p = antre[kepala++], px = p % w;
      if (px > 0) coba(p - 1);
      if (px < w - 1) coba(p + 1);
      if (p >= w) coba(p - w);
      if (p < w * (h - 1)) coba(p + w);
    }
    var R = parseInt(warna.slice(1, 3), 16), G = parseInt(warna.slice(3, 5), 16), B = parseInt(warna.slice(5, 7), 16);
    for (var q = 0; q < w * h; q++) {
      // haluskan tepi: campur sesuai jumlah tetangga yang termasuk latar
      var k = m[q], qx = q % w;
      var t = k ? 1 : ((qx > 0 && m[q - 1]) + (qx < w - 1 && m[q + 1]) + (q >= w && m[q - w]) + (q < w * (h - 1) && m[q + w])) / 5;
      if (!t) continue;
      var j = q * 4;
      out.data[j] = d[j] + (R - d[j]) * t; out.data[j + 1] = d[j + 1] + (G - d[j + 1]) * t; out.data[j + 2] = d[j + 2] + (B - d[j + 2]) * t;
      out.data[j + 3] = 255;
    }
    return out;
  }

  function siapkanLatar() {
    topeng = document.createElement('canvas'); topeng.width = asli.width; topeng.height = asli.height;
    topeng.getContext('2d').putImageData(hapusLatar(), 0, 0);
  }

  function potongan() {
    var u = UKURAN[$('ukuran').value], r = u[0] / u[1], w = asli.width, h = asli.height;
    var lw = Math.min(w, h * r) / ($('zoom').value / 100), lh = lw / r;
    return { x: (w - lw) * geserX, y: (h - lh) * geserY, w: lw, h: lh };
  }

  function gambar() {
    if (!asli) return;
    var u = UKURAN[$('ukuran').value], p = potongan();
    hasil.width = u[0]; hasil.height = u[1];
    var x = hasil.getContext('2d');
    x.fillStyle = $('latar').value || '#fff'; x.fillRect(0, 0, u[0], u[1]);
    x.imageSmoothingQuality = 'high';
    x.drawImage(topeng, p.x, p.y, p.w, p.h, 0, 0, u[0], u[1]);
    var v = $('pratinjau'); v.width = u[0]; v.height = u[1]; v.getContext('2d').drawImage(hasil, 0, 0);
    $('nilai-zoom').textContent = $('zoom').value;
    var s = susunan(); $('maks').textContent = s.maks; $('jumlah').max = s.maks;
  }

  // Pilih arah kertas yang memuat paling banyak foto.
  function susunan() {
    var u = UKURAN[$('ukuran').value], k = KERTAS[$('kertas').value], tepi = 30, sela = 20, baik = null;
    [k, [k[1], k[0]]].forEach(function (uk) {
      var kol = Math.floor((uk[0] - 2 * tepi + sela) / (u[0] + sela)), bar = Math.floor((uk[1] - 2 * tepi + sela) / (u[1] + sela));
      if (!baik || kol * bar > baik.maks) baik = { W: uk[0], H: uk[1], kol: kol, bar: bar, maks: kol * bar, sela: sela, u: u };
    });
    return baik;
  }

  // JPG dengan keterangan 300 dpi supaya ukuran cetaknya pas.
  async function jpg300(c) {
    var blob = await new Promise(function (ok, gagal) { c.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, 'image/jpeg', 0.95); });
    var a = new Uint8Array(await blob.arrayBuffer());
    if (a[2] === 0xFF && a[3] === 0xE0) { a[13] = 1; a[14] = 1; a[15] = 44; a[16] = 1; a[17] = 44; }
    return new Blob([a], { type: 'image/jpeg' });
  }

  async function unduh(c, akhiran, tombol) {
    try { M.unduh(await jpg300(c), nama + '-' + akhiran + '.jpg'); M.konfeti(tombol); }
    catch (e) { M.dialog('Gagal menyimpan', 'Memori mungkin tidak cukup.'); }
  }

  $('unduh-satu').onclick = function () { unduh(hasil, 'pasfoto-' + $('ukuran').value, this); };
  $('unduh-lembar').onclick = function () {
    var s = susunan(), n = Math.max(1, Math.min(s.maks, Math.floor(+$('jumlah').value) || s.maks));
    $('jumlah').value = n;
    var c = document.createElement('canvas'); c.width = s.W; c.height = s.H;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, s.W, s.H);
    var kol = Math.min(s.kol, n), bar = Math.ceil(n / s.kol);
    var x0 = Math.round((s.W - kol * s.u[0] - (kol - 1) * s.sela) / 2), y0 = Math.round((s.H - bar * s.u[1] - (bar - 1) * s.sela) / 2);
    x.strokeStyle = '#999'; x.lineWidth = 1;
    for (var i = 0; i < n; i++) {
      var px = x0 + (i % s.kol) * (s.u[0] + s.sela), py = y0 + Math.floor(i / s.kol) * (s.u[1] + s.sela);
      x.drawImage(hasil, px, py);
      x.strokeRect(px - 0.5, py - 0.5, s.u[0] + 1, s.u[1] + 1); // garis bantu gunting
    }
    unduh(c, 'lembar-' + $('kertas').value + '-' + $('ukuran').value, this);
  };

  var v = $('pratinjau');
  function geser(dx, dy) { // dx, dy dalam piksel foto asli
    var p = potongan(), rx = asli.width - p.w, ry = asli.height - p.h;
    if (rx > 0.5) geserX = Math.max(0, Math.min(1, geserX - dx / rx));
    if (ry > 0.5) geserY = Math.max(0, Math.min(1, geserY - dy / ry));
    gambar();
  }
  v.addEventListener('pointerdown', function (e) { e.preventDefault(); v.setPointerCapture(e.pointerId); tarik = [e.clientX, e.clientY]; });
  v.addEventListener('pointermove', function (e) {
    if (!tarik) return;
    var skala = potongan().w / v.getBoundingClientRect().width;
    geser((e.clientX - tarik[0]) * skala, (e.clientY - tarik[1]) * skala);
    tarik = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { v.addEventListener(n, function () { tarik = null; }); });
  v.addEventListener('keydown', function (e) {
    var a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!a) return;
    e.preventDefault(); var l = potongan().w / 50; geser(a[0] * l, a[1] * l);
  });

  ['ukuran', 'zoom', 'kertas'].forEach(function (id) {
    $(id).addEventListener('input', function () { gambar(); if (id !== 'zoom') $('jumlah').value = susunan().maks; });
  });
  $('latar').onchange = function () { $('blok-toleransi').hidden = !this.value; if (asli) { siapkanLatar(); gambar(); } };
  $('toleransi').oninput = function () {
    $('nilai-toleransi').textContent = this.value;
    clearTimeout(tunda); tunda = setTimeout(function () { if (asli) { siapkanLatar(); gambar(); } }, 150);
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var s;
      try { s = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      var k = Math.min(1, 1600 / Math.max(s.lebar, s.tinggi));
      asli = document.createElement('canvas'); asli.width = Math.round(s.lebar * k); asli.height = Math.round(s.tinggi * k);
      var x = asli.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, asli.width, asli.height);
      x.imageSmoothingQuality = 'high'; x.drawImage(s.img, 0, 0, asli.width, asli.height);
      URL.revokeObjectURL(s.url);
      data = x.getImageData(0, 0, asli.width, asli.height);
      nama = (files[0].name || 'foto').replace(/\.[^.]*$/, '') || 'foto';
      geserX = 0.5; geserY = 0.3; $('zoom').value = 100;
      $('unggah').hidden = true; $('kerja').hidden = false;
      siapkanLatar(); gambar(); $('jumlah').value = susunan().maks;
    }
  });
})();
