// Membuang metadata TANPA mengompres ulang (piksel tidak berubah).
(function () {
  function gabung(bagian, tipe) { return new Blob(bagian, { type: tipe }); }
  function teks(a, i, n) { return String.fromCharCode.apply(null, a.subarray(i, i + n)); }

  function segmenExif(a) {
    var i = 2;
    while (i + 4 <= a.length && a[i] === 0xFF && a[i + 1] !== 0xDA) {
      var n = (a[i + 2] << 8 | a[i + 3]) + 2;
      if (a[i + 1] === 0xE1 && teks(a, i + 4, 4) === 'Exif') return a.slice(i, i + n);
      i += n;
    }
    return null;
  }
  // Posisi nilai orientasi di dalam segmen Exif.
  function cariOrientasi(s) {
    try {
      var d = new DataView(s.buffer, s.byteOffset, s.byteLength), t = 10;
      var le = d.getUint16(t) === 0x4949;
      var ifd = t + d.getUint32(t + 4, le), jumlah = d.getUint16(ifd, le);
      for (var k = 0; k < jumlah; k++) {
        var e = ifd + 2 + k * 12;
        if (d.getUint16(e, le) === 0x0112) return { pos: e + 8, le: le, nilai: d.getUint16(e + 8, le) };
      }
    } catch (err) {}
    return null;
  }
  function exifOrientasiSaja(o) {
    return new Uint8Array([0xFF, 0xE1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8,
      0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);
  }

  function jpeg(a) {
    if (a[0] !== 0xFF || a[1] !== 0xD8) throw new Error('rusak');
    var exif = segmenExif(a), o = exif && cariOrientasi(exif);
    var bagian = [a.subarray(0, 2)];
    if (o && o.nilai > 1 && o.nilai <= 8) bagian.push(exifOrientasiSaja(o.nilai));
    var i = 2;
    while (i + 1 < a.length) {
      if (a[i] !== 0xFF) throw new Error('rusak');
      var m = a[i + 1];
      if (m === 0xFF) { i++; continue; }
      if (m === 0xD9) { bagian.push(a.subarray(i, i + 2)); return gabung(bagian, 'image/jpeg'); } // buang data setelah akhir gambar
      var n = (a[i + 2] << 8 | a[i + 3]) + 2;
      // simpan struktur gambar, JFIF, profil warna ICC, dan penanda Adobe
      var buang = m === 0xFE || (m >= 0xE1 && m <= 0xEF && m !== 0xEE &&
        !(m === 0xE2 && teks(a, i + 4, 11) === 'ICC_PROFILE'));
      var akhir = i + n;
      if (m === 0xDA) {
        while (akhir + 1 < a.length && !(a[akhir] === 0xFF && a[akhir + 1] !== 0 && a[akhir + 1] !== 0xFF &&
          !(a[akhir + 1] >= 0xD0 && a[akhir + 1] <= 0xD7))) akhir++;
      }
      if (!buang) bagian.push(a.subarray(i, akhir));
      i = akhir;
    }
    return gabung(bagian, 'image/jpeg');
  }

  function png(a) {
    var d = new DataView(a.buffer), bagian = [a.subarray(0, 8)], i = 8;
    while (i + 12 <= a.length) {
      var n = d.getUint32(i) + 12, jenis = teks(a, i + 4, 4);
      if (!/^(eXIf|tEXt|zTXt|iTXt|tIME)$/.test(jenis)) bagian.push(a.subarray(i, i + n));
      i += n;
      if (jenis === 'IEND') break;
    }
    return gabung(bagian, 'image/png');
  }

  function webp(a) {
    var d = new DataView(a.buffer), bagian = [], i = 12, total = 4;
    while (i + 8 <= a.length) {
      var jenis = teks(a, i, 4), n = d.getUint32(i + 4, true); n += 8 + (n & 1);
      if (jenis !== 'EXIF' && jenis !== 'XMP ') {
        var potong = a.slice(i, i + n);
        if (jenis === 'VP8X') potong[8] &= ~0x0C;
        bagian.push(potong); total += potong.length;
      }
      i += n;
    }
    var kepala = a.slice(0, 12);
    new DataView(kepala.buffer).setUint32(4, total, true);
    return gabung([kepala].concat(bagian), 'image/webp');
  }

  async function baca(file) { return new Uint8Array(await file.arrayBuffer()); }

  M.metadata = {
    bisaBersihkan: function (tipe) { return /^image\/(jpeg|png|webp)$/.test(tipe); },
    bersihkan: async function (file) {
      var a = await baca(file);
      return file.type === 'image/png' ? png(a) : file.type === 'image/webp' ? webp(a) : jpeg(a);
    },
    // Segmen Exif asli dengan orientasi direset (gambar hasil sudah tegak).
    ambilExif: async function (file) {
      if (file.type !== 'image/jpeg') return null;
      var s = segmenExif(await baca(file));
      if (!s) return null;
      var o = cariOrientasi(s);
      if (o) new DataView(s.buffer).setUint16(o.pos, 1, o.le);
      return s;
    },
    // Tambah segmen komentar kosong ke JPG sampai ukurannya minimal sekian byte.
    tambahIsi: async function (blob, minByte) {
      var a = new Uint8Array(await blob.arrayBuffer()), i = 2;
      while (i + 4 <= a.length && a[i] === 0xFF && a[i + 1] !== 0xDB && a[i + 1] !== 0xDA) i += (a[i + 2] << 8 | a[i + 3]) + 2;
      var sisa = minByte - a.length, isi = [];
      while (sisa > 0) {
        var n = Math.max(4, Math.min(sisa, 65537)), s = new Uint8Array(n);
        s[0] = 0xFF; s[1] = 0xFE; s[2] = (n - 2) >> 8; s[3] = (n - 2) & 255;
        isi.push(s); sisa -= n;
      }
      return gabung([a.subarray(0, i)].concat(isi, [a.subarray(i)]), 'image/jpeg');
    },
    tempelExif: function (blob, exif) {
      return gabung([blob.slice(0, 2), exif, blob.slice(2)], 'image/jpeg');
    }
  };
})();
