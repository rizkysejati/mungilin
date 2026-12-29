(function () {
  var $ = function (id) { return document.getElementById(id); };
  var daftar = [], sibuk = false;
  var KERTAS = { a4: [595.28, 841.89], letter: [612, 792] };
  var MUTU = { kecil: [1240, 0.6], sedang: [1754, 0.75], tajam: [3508, 0.9] }; // sisi terpanjang (px), kualitas JPG

  function gambar() {
    var ol = $('daftar'); ol.textContent = '';
    daftar.forEach(function (it, i) {
      var li = document.createElement('li');
      var g = document.createElement(it.mini ? 'img' : 'i');
      if (it.mini) { g.src = it.mini; g.alt = ''; } else g.className = 'kosong';
      var t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = it.file.name || 'foto-tempel';
      s.textContent = 'Halaman ' + (i + 1) + ' · ' + M.formatUkuran(it.file.size);
      t.append(b, s); li.append(g, t);
      [['↑', 'Naikkan', -1], ['↓', 'Turunkan', 1], ['×', 'Hapus', 0]].forEach(function (a) {
        var x = document.createElement('button');
        x.type = 'button'; x.className = 'ikon'; x.textContent = a[0];
        x.setAttribute('aria-label', a[1] + ' ' + b.textContent);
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
  }

  function kosongkan() { daftar = []; gambar(); $('status').textContent = ''; $('kerja').hidden = true; $('unggah').hidden = false; }

  // foto -> JPG sesuai tingkat mutu (latar putih untuk yang transparan)
  async function keJpg(file, maks, q) {
    var s = await M.kompres.buka(file);
    try {
      var skala = Math.min(1, maks / Math.max(s.lebar, s.tinggi));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(s.lebar * skala)); c.height = Math.max(1, Math.round(s.tinggi * skala));
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = 'high';
      x.drawImage(s.img, 0, 0, c.width, c.height);
      var blob = await new Promise(function (ok, gagal) { c.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, 'image/jpeg', q); });
      return { data: await blob.arrayBuffer(), w: c.width, h: c.height };
    } finally { URL.revokeObjectURL(s.url); }
  }

  async function buat() {
    if (sibuk || !daftar.length) return;
    sibuk = true; $('buat').disabled = true; gambar();
    var urutan = daftar.slice();
    try {
      await M.muatSkrip('js/vendor/pdf-lib.min.js');
      var pdf = await window.PDFLib.PDFDocument.create();
      var m = MUTU[$('mutu').value], jenis = $('kertas').value;
      for (var i = 0; i < urutan.length; i++) {
        $('status').textContent = 'Menyusun halaman ' + (i + 1) + ' dari ' + urutan.length + '...';
        var f = await keJpg(urutan[i].file, m[0], m[1]);
        var img = await pdf.embedJpg(f.data);
        if (jenis === 'foto') {
          // 150 dpi supaya ukuran halaman masuk akal
          var pw = f.w * 72 / 150, ph = f.h * 72 / 150;
          pdf.addPage([pw, ph]).drawImage(img, { x: 0, y: 0, width: pw, height: ph });
        } else {
          var k = KERTAS[jenis], datar = f.w > f.h, W = datar ? k[1] : k[0], H = datar ? k[0] : k[1];
          var tepi = +$('margin').value, s = Math.min((W - 2 * tepi) / f.w, (H - 2 * tepi) / f.h);
          pdf.addPage([W, H]).drawImage(img, { x: (W - f.w * s) / 2, y: (H - f.h * s) / 2, width: f.w * s, height: f.h * s });
        }
      }
      var blob = new Blob([await pdf.save()], { type: 'application/pdf' });
      M.unduh(blob, 'mungilin-foto.pdf');
      $('status').textContent = 'PDF jadi: ' + urutan.length + ' halaman, ' + M.formatUkuran(blob.size) + ' ✓';
      M.konfeti($('buat'));
    } catch (e) {
      $('status').textContent = '';
      M.dialog('PDF gagal dibuat', e.message === 'muat' ? 'Pustaka PDF gagal dimuat. Periksa koneksi.' : 'Ada foto yang rusak, atau memori tidak cukup. Coba pilih ukuran file “Kecil”.');
    }
    sibuk = false; $('buat').disabled = false; gambar();
  }

  $('buat').onclick = buat;
  $('kosongkan').onclick = kosongkan;
  $('kertas').onchange = function () { $('blok-margin').hidden = this.value === 'foto'; };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var baru = files.slice(0, Math.max(0, 50 - daftar.length)).map(function (f) { return { file: f }; });
      if (baru.length < files.length) M.dialog('Terlalu banyak', 'Maksimal 50 foto. Sisanya dilewati.');
      daftar = daftar.concat(baru);
      $('unggah').hidden = true; $('kerja').hidden = false; $('status').textContent = '';
      gambar();
      for (var i = 0; i < baru.length; i++) {
        try {
          var s = await M.kompres.buka(baru[i].file), c = document.createElement('canvas'), k = 96 / Math.max(s.lebar, s.tinggi);
          c.width = Math.max(1, s.lebar * k); c.height = Math.max(1, s.tinggi * k);
          c.getContext('2d').drawImage(s.img, 0, 0, c.width, c.height);
          baru[i].mini = c.toDataURL('image/png');
          URL.revokeObjectURL(s.url);
        } catch (e) {
          daftar.splice(daftar.indexOf(baru[i]), 1);
          M.toast((baru[i].file.name || 'File') + ' tidak bisa dibuka, dilewati.');
        }
        if (!sibuk) gambar();
      }
      if (!daftar.length) kosongkan();
    }
  });
})();
