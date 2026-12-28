// Mesin kompres: tanpa DOM halaman, bisa dipakai ulang untuk batch (v2).
(function () {
  var iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var BATAS_PIKSEL = iOS ? 16700000 : 50000000;

  function kanvasKosong(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // Foto iPhone (HEIC) diubah dulu ke JPG; pustakanya hanya dimuat saat dibutuhkan.
  var hasilHeic = new WeakMap(), muatHeic = null;
  function adalahHeic(f) { return /\.(heic|heif)$/i.test(f.name || '') || /hei[cf]/.test(f.type); }
  function dariHeic(file) {
    if (!hasilHeic.has(file)) {
      muatHeic = muatHeic || muatSkrip(M.akar + 'js/vendor/heic-to.js').catch(function (e) { muatHeic = null; throw e; });
      var janji = muatHeic.then(function () { return window.HeicTo({ blob: file, type: 'image/jpeg', quality: 0.95 }); });
      janji.catch(function () { hasilHeic.delete(file); });
      hasilHeic.set(file, janji);
    }
    return hasilHeic.get(file);
  }

  // Buka file jadi sumber gambar. Orientasi EXIF diterapkan oleh peramban.
  function buka(file) {
    if (adalahHeic(file)) {
      return dariHeic(file).then(function (jpg) {
        return muatGambar(jpg).then(function (s) { s.tampil = jpg; return s; });
      });
    }
    return muatGambar(file);
  }
  function muatGambar(file) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
        ok({ img: img, lebar: w, tinggi: h, url: url });
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('rusak')); };
      img.src = url;
    });
  }

  function gambar(sumber, w, h, latar) {
    var c = kanvasKosong(w, h), x = c.getContext('2d', { willReadFrequently: true });
    if (!x) throw new Error('memori');
    if (latar) { x.fillStyle = latar; x.fillRect(0, 0, w, h); }
    x.imageSmoothingQuality = 'high';
    x.drawImage(sumber.img, 0, 0, w, h);
    return c;
  }

  function keBlob(c, tipe, q) {
    return new Promise(function (ok, gagal) {
      c.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, tipe, q);
    });
  }

  var pekerja = null, urut = 0, tunggu = {};
  function muatSkrip(src) {
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = gagal;
      document.head.appendChild(s);
    });
  }
  // Dipakai bila Worker tidak tersedia (misalnya dibuka langsung dari file).
  function pngTanpaPekerja(buffer, w, h, warna) {
    var siap = window.UPNG ? Promise.resolve()
      : muatSkrip(M.akar + 'js/vendor/pako.min.js').then(function () { return muatSkrip(M.akar + 'js/vendor/upng.js'); });
    return siap.then(function () { return window.UPNG.encode([buffer], w, h, warna); });
  }
  function pngDiPekerja(buffer, w, h, warna) {
    if (location.protocol === 'file:' || !window.Worker) return pngTanpaPekerja(buffer, w, h, warna);
    if (!pekerja) {
      pekerja = new Worker(M.akar + 'js/kompres/png-worker.js');
      pekerja.onmessage = function (e) {
        var t = tunggu[e.data.id]; delete tunggu[e.data.id];
        if (!t) return;
        e.data.galat ? t.gagal(new Error('memori')) : t.ok(e.data.hasil);
      };
      pekerja.onerror = function () {
        Object.keys(tunggu).forEach(function (k) { tunggu[k].gagal(new Error('pekerja')); delete tunggu[k]; });
        pekerja = null;
      };
    }
    return new Promise(function (ok, gagal) {
      var id = ++urut;
      tunggu[id] = { ok: ok, gagal: gagal };
      pekerja.postMessage({ id: id, buffer: buffer, lebar: w, tinggi: h, warna: warna }, [buffer]);
    });
  }

  function png(c, warna) {
    // warna 0 = tanpa pengurangan warna (lossless)
    var data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer;
    return pngDiPekerja(data, c.width, c.height, warna).then(function (buf) {
      return new Blob([buf], { type: 'image/png' });
    });
  }

  function ukuranAwal(sumber, o) {
    var skala = 1, sisi = Math.max(sumber.lebar, sumber.tinggi);
    if (o.ubah === 'sisi' && o.nilaiUbah > 0) skala = Math.min(1, o.nilaiUbah / sisi);
    if (o.ubah === 'persen' && o.nilaiUbah > 0) skala = Math.min(400, o.nilaiUbah) / 100;
    var piksel = sumber.lebar * sumber.tinggi * skala * skala, dibatasi = false;
    if (piksel > BATAS_PIKSEL) { skala *= Math.sqrt(BATAS_PIKSEL / piksel); dibatasi = true; }
    return { skala: skala, dibatasi: dibatasi };
  }

  function dim(sumber, skala) {
    return [Math.max(1, Math.round(sumber.lebar * skala)), Math.max(1, Math.round(sumber.tinggi * skala))];
  }

  async function cariTarget(sumber, o, tipe, skala, latar, batal) {
    var batas = o.batasByte;
    for (var putaran = 0; putaran < 14; putaran++) {
      if (batal()) return null;
      var d = dim(sumber, skala), c = gambar(sumber, d[0], d[1], latar), blob, kecil = null;

      if (tipe === 'image/png') {
        var urutan = [0, 256, 128];
        for (var i = 0; i < urutan.length; i++) {
          blob = await png(c, urutan[i]);
          if (batal()) return null;
          // lewati lossless bila hasilnya malah lebih besar dari file asli
          if (blob.size <= batas && !(urutan[i] === 0 && blob.size > o.ukuranAsli)) return { blob: blob, lebar: d[0], tinggi: d[1] };
        }
        kecil = blob;
      } else {
        blob = await keBlob(c, tipe, 0.95);
        if (blob.size <= batas) {
          // foto sudah ringkas: turunkan sedikit supaya hasil tidak membengkak
          var cadangan = [0.85, 0.75, 0.65];
          for (var k = 0; k < cadangan.length && blob.size > o.ukuranAsli; k++) blob = await keBlob(c, tipe, cadangan[k]);
          return { blob: blob, lebar: d[0], tinggi: d[1] };
        }
        // Kualitas minimum 0.5: di bawah itu lebih baik mengecilkan dimensi.
        kecil = await keBlob(c, tipe, 0.5);
        if (kecil.size <= batas) {
          var bawah = 0.5, atas = 0.95, terbaik = kecil;
          for (var j = 0; j < 7; j++) {
            var tengah = (bawah + atas) / 2;
            blob = await keBlob(c, tipe, tengah);
            if (batal()) return null;
            if (blob.size <= batas) { terbaik = blob; bawah = tengah; } else atas = tengah;
          }
          return { blob: terbaik, lebar: d[0], tinggi: d[1] };
        }
      }
      if (Math.max(d[0], d[1]) <= 16) break;
      var faktor = Math.sqrt(batas / kecil.size) * 0.97;
      skala *= Math.min(0.9, Math.max(0.3, faktor));
      c.width = c.height = 0;
    }
    throw new Error('mustahil');
  }

  M.kompres = {
    buka: buka,
    bisaWebP: kanvasKosong(2, 2).toDataURL('image/webp').indexOf('data:image/webp') === 0,
    tipeHasil: function (file, format) {
      if (format !== 'asli') return format;
      if (file.type === 'image/png' || file.type === 'image/svg+xml' || file.type === 'image/gif') return 'image/png';
      if (file.type === 'image/webp' && M.kompres.bisaWebP) return 'image/webp';
      return 'image/jpeg';
    },
    // o: {mode, kualitas, batasByte, format, ubah, nilaiUbah, latar}
    proses: async function (file, sumber, o, batal) {
      var tipe = M.kompres.tipeHasil(file, o.format);
      var latar = tipe === 'image/jpeg' ? o.latar : null;
      var awal = ukuranAwal(sumber, o), hasil;
      o.ukuranAsli = file.size;
      if (o.mode === 'target') {
        hasil = await cariTarget(sumber, o, tipe, awal.skala, latar, batal);
      } else {
        var d = dim(sumber, awal.skala), c = gambar(sumber, d[0], d[1], latar), blob;
        if (tipe === 'image/png') {
          var warna = o.kualitas >= 100 ? 0 : Math.max(2, Math.round(256 * o.kualitas / 100));
          blob = await png(c, warna);
        } else {
          blob = await keBlob(c, tipe, o.kualitas / 100);
        }
        hasil = { blob: blob, lebar: d[0], tinggi: d[1] };
      }
      if (!hasil || batal()) return null;
      hasil.tipe = tipe;
      hasil.dibatasi = awal.dibatasi;
      return hasil;
    }
  };
})();
