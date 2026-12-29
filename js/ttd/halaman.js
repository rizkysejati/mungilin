(function () {
  var $ = function (id) { return document.getElementById(id); };
  var asli = null, terang = null, kertas = null, hasil = $('kanvas'), nama = 'tanda-tangan', kosong = true;

  // Hitung kecerahan tiap piksel dan perkiraan warna kertas di sekitarnya,
  // supaya kertas yang pencahayaannya tidak rata tetap bersih.
  function siapkan() {
    var w = asli.width, h = asli.height, d = asli.getContext('2d').getImageData(0, 0, w, h).data;
    terang = new Uint8Array(w * h);
    for (var i = 0; i < w * h; i++) terang[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    var K = 24, kw = Math.ceil(w / K), kh = Math.ceil(h / K), petak = new Float32Array(kw * kh);
    for (var py = 0; py < kh; py++) for (var px = 0; px < kw; px++) {
      var hist = new Uint32Array(256), n = 0;
      for (var y = py * K; y < Math.min(h, (py + 1) * K); y++)
        for (var x = px * K; x < Math.min(w, (px + 1) * K); x++) { hist[terang[y * w + x]]++; n++; }
      var batas = n * 0.2, v = 255;
      while (v > 0 && (batas -= hist[v]) > 0) v--;
      petak[py * kw + px] = v;
    }
    // ambil yang paling terang di sekitar supaya goresan tebal tidak dikira kertas
    kertas = new Float32Array(w * h);
    var halus = new Float32Array(kw * kh);
    for (var a = 0; a < kh; a++) for (var b = 0; b < kw; b++) {
      var m = 0;
      for (var da = -2; da <= 2; da++) for (var db = -2; db <= 2; db++) {
        var yy = a + da, xx = b + db;
        if (yy >= 0 && yy < kh && xx >= 0 && xx < kw) m = Math.max(m, petak[yy * kw + xx]);
      }
      halus[a * kw + b] = m;
    }
    for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) {
      var gx = Math.max(0, Math.min(kw - 1, x2 / K - 0.5)), gy = Math.max(0, Math.min(kh - 1, y2 / K - 0.5));
      var x0 = gx | 0, y0 = gy | 0, x1 = Math.min(kw - 1, x0 + 1), y1 = Math.min(kh - 1, y0 + 1), fx = gx - x0, fy = gy - y0;
      kertas[y2 * w + x2] = (halus[y0 * kw + x0] * (1 - fx) + halus[y0 * kw + x1] * fx) * (1 - fy) + (halus[y1 * kw + x0] * (1 - fx) + halus[y1 * kw + x1] * fx) * fy;
    }
  }

  function olah() {
    var w = asli.width, h = asli.height, data = asli.getContext('2d').getImageData(0, 0, w, h), d = data.data;
    var ambang = 105 - +$('peka').value, warna = $('warna').value; // makin peka, makin kecil ambangnya
    var R = parseInt(warna.slice(1, 3), 16), G = parseInt(warna.slice(3, 5), 16), B = parseInt(warna.slice(5, 7), 16);
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var i = 0; i < w * h; i++) {
      var beda = kertas[i] - terang[i];
      var alfa = Math.max(0, Math.min(1, (beda - ambang * 0.6) / (ambang * 0.8)));
      var j = i * 4;
      d[j + 3] = Math.round(alfa * 255);
      if (warna) { d[j] = R; d[j + 1] = G; d[j + 2] = B; }
      if (alfa > 0.5) {
        var x = i % w, y = (i / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    kosong = x1 < 0;
    $('unduh').disabled = $('unduh-putih').disabled = kosong;
    if (kosong) { hasil.width = hasil.height = 1; $('status').textContent = 'Belum ada goresan terbaca. Naikkan kepekaan.'; return; }
    // pangkas ke sekitar goresan
    var tepi = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04) + 4;
    x0 = Math.max(0, x0 - tepi); y0 = Math.max(0, y0 - tepi); x1 = Math.min(w - 1, x1 + tepi); y1 = Math.min(h - 1, y1 + tepi);
    hasil.width = x1 - x0 + 1; hasil.height = y1 - y0 + 1;
    hasil.getContext('2d').putImageData(data, -x0, -y0, x0, y0, hasil.width, hasil.height);
    $('status').textContent = hasil.width + '×' + hasil.height + ' px';
  }

  function simpan(putih, tombol) {
    var c = hasil, tipe = 'image/png';
    if (putih) {
      c = document.createElement('canvas'); c.width = hasil.width; c.height = hasil.height; tipe = 'image/jpeg';
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(hasil, 0, 0);
    }
    c.toBlob(function (b) {
      if (!b) return M.dialog('Gagal menyimpan', 'Memori tidak cukup.');
      M.unduh(b, nama + '-ttd.' + (putih ? 'jpg' : 'png')); M.konfeti(tombol);
    }, tipe, 0.92);
  }

  var tunda = null;
  $('peka').oninput = function () { $('nilai-peka').textContent = this.value; clearTimeout(tunda); tunda = setTimeout(olah, 120); };
  $('warna').onchange = olah;
  $('putar').onclick = function () {
    var c = document.createElement('canvas'); c.width = asli.height; c.height = asli.width;
    var x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(asli, 0, 0);
    asli = c; siapkan(); olah();
  };
  $('unduh').onclick = function () { simpan(false, this); };
  $('unduh-putih').onclick = function () { simpan(true, this); };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var s;
      try { s = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      var k = Math.min(1, 1600 / Math.max(s.lebar, s.tinggi));
      asli = document.createElement('canvas'); asli.width = Math.max(1, Math.round(s.lebar * k)); asli.height = Math.max(1, Math.round(s.tinggi * k));
      var x = asli.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, asli.width, asli.height);
      x.drawImage(s.img, 0, 0, asli.width, asli.height);
      URL.revokeObjectURL(s.url);
      nama = (files[0].name || 'foto').replace(/\.[^.]*$/, '') || 'foto';
      $('unggah').hidden = true; $('kerja').hidden = false;
      siapkan(); olah();
    }
  });
})();
