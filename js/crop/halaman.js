(function () {
  var $ = function (id) { return document.getElementById(id); };
  var sumber = null, file = null, seperempat = 0, fx = 1, fy = 1, tarik = null;
  var kerja = document.createElement('canvas'); // foto setelah diputar/dibalik, resolusi penuh
  var k = { x: 0, y: 0, w: 1, h: 1 };           // area potong, pecahan 0..1
  var MIN = 0.03;

  function susun() {
    var sudut = (seperempat * 90 + +$('sudut').value) * Math.PI / 180;
    var w = sumber.lebar, h = sumber.tinggi;
    // batasi agar kanvas tetap muat di memori HP
    var s = Math.min(1, Math.sqrt(16000000 / (w * h) / 1.0));
    w *= s; h *= s;
    var c = Math.abs(Math.cos(sudut)), sn = Math.abs(Math.sin(sudut));
    var bw = w * c + h * sn, bh = w * sn + h * c;
    var muat = Math.min(1, Math.sqrt(16000000 / (bw * bh)));
    kerja.width = Math.round(bw * muat); kerja.height = Math.round(bh * muat);
    var x = kerja.getContext('2d');
    x.translate(kerja.width / 2, kerja.height / 2);
    x.rotate(sudut); x.scale(fx, fy);
    x.imageSmoothingQuality = 'high';
    x.drawImage(sumber.img, -w * muat / 2, -h * muat / 2, w * muat, h * muat);

    var p = $('pratinjau'), t = Math.min(1, 1200 / Math.max(kerja.width, kerja.height));
    p.width = Math.round(kerja.width * t); p.height = Math.round(kerja.height * t);
    p.getContext('2d').drawImage(kerja, 0, 0, p.width, p.height);
    $('nilai-sudut').textContent = $('sudut').value;
  }

  // Pasang kotak sebesar mungkin di tengah sesuai rasio.
  function kotakBaru() {
    var r = +$('rasio').value;
    k = { x: 0, y: 0, w: 1, h: 1 };
    if (r) {
      var rf = r * kerja.height / kerja.width; // rasio dalam satuan pecahan
      if (rf < 1) { k.w = rf; k.x = (1 - rf) / 2; } else { k.h = 1 / rf; k.y = (1 - k.h) / 2; }
    }
    tampil();
  }

  function piksel() {
    var x = Math.round(k.x * kerja.width), y = Math.round(k.y * kerja.height);
    return { x: x, y: y, w: Math.max(1, Math.round(k.w * kerja.width)), h: Math.max(1, Math.round(k.h * kerja.height)) };
  }
  function tampil() {
    var s = $('kotak').style;
    s.left = k.x * 100 + '%'; s.top = k.y * 100 + '%'; s.width = k.w * 100 + '%'; s.height = k.h * 100 + '%';
    var p = piksel();
    $('dimensi').textContent = 'Hasil: ' + p.w + '×' + p.h + ' px';
  }
  function jepit(v, a, b) { return Math.max(a, Math.min(b, v)); }

  $('kotak').addEventListener('pointerdown', function (e) {
    e.preventDefault();
    tarik = { p: e.target.dataset.p, x: e.clientX, y: e.clientY, k: Object.assign({}, k) };
  });
  addEventListener('pointermove', function (e) {
    if (!tarik) return;
    var r = $('bidang').getBoundingClientRect(), a = tarik.k;
    var dx = (e.clientX - tarik.x) / r.width, dy = (e.clientY - tarik.y) / r.height;
    if (!tarik.p) {
      k.x = jepit(a.x + dx, 0, 1 - a.w); k.y = jepit(a.y + dy, 0, 1 - a.h);
      return tampil();
    }
    var kiri = tarik.p[1] === 'w', atas = tarik.p[0] === 'n';
    var jx = kiri ? a.x + a.w : a.x, jy = atas ? a.y + a.h : a.y; // sudut yang diam
    var maksW = kiri ? jx : 1 - jx, maksH = atas ? jy : 1 - jy;
    var w = jepit(a.w + (kiri ? -dx : dx), MIN, maksW), h = jepit(a.h + (atas ? -dy : dy), MIN, maksH);
    var rasio = +$('rasio').value;
    if (rasio) {
      var rf = rasio * kerja.height / kerja.width;
      h = w / rf;
      if (h > maksH) { h = maksH; w = h * rf; }
    }
    k = { x: kiri ? jx - w : jx, y: atas ? jy - h : jy, w: w, h: h };
    tampil();
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { tarik = null; }); });
  $('kotak').addEventListener('keydown', function (e) {
    var arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!arah) return;
    e.preventDefault();
    k.x = jepit(k.x + arah[0] * 0.01, 0, 1 - k.w); k.y = jepit(k.y + arah[1] * 0.01, 0, 1 - k.h);
    tampil();
  });

  function ubah() { if (sumber) { susun(); kotakBaru(); } }
  // setelah dibalik, arah putar terasa terbalik; jaga agar tombol tetap sesuai tampilan
  function putar(n) { seperempat = (seperempat + n + 4) % 4; ubah(); }
  function balik(datar) {
    if (datar) fx = -fx; else fy = -fy;
    // cermin terhadap layar: balik sudut putarnya juga
    seperempat = (4 - seperempat) % 4;
    $('sudut').value = -$('sudut').value;
    ubah();
  }
  $('kiri').onclick = function () { putar(-1); };
  $('kanan').onclick = function () { putar(1); };
  $('balik-x').onclick = function () { balik(true); };
  $('balik-y').onclick = function () { balik(false); };
  $('sudut').oninput = ubah;
  $('rasio').onchange = kotakBaru;
  function awal() { seperempat = 0; fx = fy = 1; $('sudut').value = 0; $('rasio').value = '0'; }
  $('reset').onclick = function () { awal(); ubah(); };

  $('unduh').onclick = async function () {
    try {
      var p = piksel(), tipe = M.kompres.tipeHasil(file, 'asli');
      var c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
      var x = c.getContext('2d');
      if (tipe === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, p.w, p.h); }
      x.drawImage(kerja, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
      var blob = await new Promise(function (ok, gagal) { c.toBlob(function (b) { b ? ok(b) : gagal(); }, tipe, 0.92); });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = M.namaHasil(file.name, tipe, 'potong');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      M.konfeti($('unduh'));
    } catch (e) { M.dialog('Gagal menyimpan', 'Memori mungkin tidak cukup untuk foto sebesar ini.'); }
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      if (files.length > 1) M.toast('Potong dan putar dikerjakan satu foto dulu.');
      var baru;
      try { baru = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      if (sumber) URL.revokeObjectURL(sumber.url);
      sumber = baru; file = files[0];
      $('unggah').hidden = true; $('kerja').hidden = false;
      awal(); ubah();
    }
  });
})();
