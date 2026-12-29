(function () {
  var $ = function (id) { return document.getElementById(id); };
  var piksel = null, warna = [];

  // Median cut: belah kelompok warna paling beragam sampai jumlahnya cukup.
  function rentang(k) {
    var baik = [0, 0];
    for (var c = 0; c < 3; c++) {
      var mn = 255, mx = 0;
      for (var i = 0; i < k.length; i++) { var v = k[i][c]; if (v < mn) mn = v; if (v > mx) mx = v; }
      if (mx - mn > baik[0]) baik = [mx - mn, c];
    }
    return baik;
  }
  function ambil(n) {
    var kel = [piksel];
    while (kel.length < n) {
      var pilih = -1, skor = 0, info;
      kel.forEach(function (k, i) {
        var r = rentang(k), s = r[0] * Math.sqrt(k.length);
        if (r[0] > 8 && s > skor) { skor = s; pilih = i; info = r; }
      });
      if (pilih < 0) break;
      var k = kel[pilih], c = info[1];
      k.sort(function (a, b) { return a[c] - b[c]; });
      // potong di batas warna terdekat dari tengah, supaya warna yang sama tidak terbelah
      var m = k.length >> 1, a = m, b = m;
      while (a > 0 && k[a - 1][c] === k[m][c]) a--;
      while (b < k.length && k[b][c] === k[m][c]) b++;
      m = a > 0 && (m - a <= b - m || b === k.length) ? a : b;
      kel.splice(pilih, 1, k.slice(0, m), k.slice(m));
    }
    return kel.sort(function (a, b) { return b.length - a.length; }).map(function (k) {
      var t = [0, 0, 0];
      k.forEach(function (p) { t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; });
      return {
        hex: '#' + t.map(function (v) { return ('0' + Math.round(v / k.length).toString(16)).slice(-2); }).join('').toUpperCase(),
        persen: Math.max(1, Math.round(k.length / piksel.length * 100)),
        terang: (t[0] * 0.299 + t[1] * 0.587 + t[2] * 0.114) / k.length > 140
      };
    });
  }

  async function salin(teks) {
    try { await navigator.clipboard.writeText(teks); M.toast('Disalin'); }
    catch (e) { M.dialog('Tidak bisa menyalin otomatis', teks); }
  }

  function tampil() {
    var n = +$('jumlah').value;
    $('nilai-jumlah').textContent = n;
    warna = ambil(n);
    var ul = $('daftar'); ul.textContent = '';
    warna.forEach(function (w) {
      var li = document.createElement('li'), t = document.createElement('button');
      t.type = 'button'; t.style.background = w.hex; t.style.color = w.terang ? '#111' : '#fff';
      var b = document.createElement('b'), s = document.createElement('span');
      b.textContent = w.hex; s.textContent = w.persen + '%';
      t.append(b, s); t.onclick = function () { salin(w.hex); };
      li.append(t); ul.append(li);
    });
  }

  $('jumlah').oninput = tampil;
  $('salin-css').onclick = function () {
    salin(':root {\n' + warna.map(function (w, i) { return '  --warna-' + (i + 1) + ': ' + w.hex + ';'; }).join('\n') + '\n}');
  };
  $('unduh').onclick = function () {
    var c = document.createElement('canvas'), L = 240;
    c.width = L * warna.length; c.height = 320;
    var x = c.getContext('2d');
    x.font = 'bold 32px system-ui, sans-serif'; x.textAlign = 'center';
    warna.forEach(function (w, i) {
      x.fillStyle = w.hex; x.fillRect(i * L, 0, L, 320);
      x.fillStyle = w.terang ? '#111' : '#fff'; x.fillText(w.hex, i * L + L / 2, 285);
    });
    c.toBlob(function (b) { b ? M.unduh(b, 'mungilin-palet.png') : M.dialog('Gagal menyimpan', 'Memori tidak cukup.'); }, 'image/png');
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var s;
      try { s = await M.kompres.buka(files[0]); }
      catch (e) { return M.dialog('Foto tidak bisa dibuka', 'File mungkin rusak atau tidak didukung.'); }
      var v = $('pratinjau'), k = Math.min(1, 600 / Math.max(s.lebar, s.tinggi));
      v.width = Math.max(1, Math.round(s.lebar * k)); v.height = Math.max(1, Math.round(s.tinggi * k));
      v.getContext('2d').drawImage(s.img, 0, 0, v.width, v.height);
      var c = document.createElement('canvas'), k2 = Math.min(1, 160 / Math.max(s.lebar, s.tinggi));
      c.width = Math.max(1, Math.round(s.lebar * k2)); c.height = Math.max(1, Math.round(s.tinggi * k2));
      var x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s.img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(s.url);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      piksel = [];
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 127) piksel.push([d[i], d[i + 1], d[i + 2]]);
      if (!piksel.length) return M.dialog('Tidak ada warna', 'Gambar ini sepenuhnya transparan.');
      $('unggah').hidden = true; $('kerja').hidden = false;
      tampil();
    }
  });
})();
