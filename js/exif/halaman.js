(function () {
  var $ = function (id) { return document.getElementById(id); };
  var daftar = [];
  var TAG = {
    0x010F: 'Merek kamera', 0x0110: 'Model kamera', 0x0131: 'Perangkat lunak', 0x0132: 'Waktu diubah', 0x013B: 'Pembuat', 0x8298: 'Hak cipta',
    0x9003: 'Waktu dipotret', 0x829A: 'Kecepatan rana (detik)', 0x829D: 'Bukaan (f/)', 0x8827: 'ISO', 0x920A: 'Panjang fokus (mm)', 0xA434: 'Lensa',
    0x0112: 'Orientasi'
  };
  var BESAR = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8];

  function teks(a, i, n) { var s = ''; for (var k = i; k < i + n && k < a.length; k++) s += String.fromCharCode(a[k]); return s; }
  function utf8(a) { return new TextDecoder().decode(a).replace(/\0+$/, '').trim(); }

  // t = awal header TIFF di dalam berkas
  function tiff(a, t, hasil) {
    var d = new DataView(a.buffer, a.byteOffset + t, a.length - t), le = d.getUint16(0) === 0x4949;
    var u16 = function (p) { return d.getUint16(p, le); }, u32 = function (p) { return d.getUint32(p, le); };
    function nilai(e) {
      var jenis = u16(e + 2), n = u32(e + 4), besar = BESAR[jenis] || 0;
      if (!besar || n > 4096) return null;
      var p = besar * n > 4 ? u32(e + 8) : e + 8;
      if (jenis === 2) return utf8(a.subarray(t + p, t + p + n));
      var v = [];
      for (var i = 0; i < n && i < 4; i++) {
        var q = p + i * besar;
        v.push(jenis === 3 ? u16(q) : jenis === 4 ? u32(q) : jenis === 5 ? u32(q) / (u32(q + 4) || 1) : jenis === 10 ? d.getInt32(q, le) / (d.getInt32(q + 4, le) || 1) : d.getUint8(q));
      }
      return v;
    }
    function ifd(p, gps, dalam) {
      var n = u16(p), g = {};
      for (var k = 0; k < n; k++) {
        try {
          var e = p + 2 + k * 12, tag = u16(e);
          if (!gps && (tag === 0x8769 || tag === 0x8825) && dalam < 2) { ifd(u32(e + 8), tag === 0x8825, dalam + 1); continue; }
          var v = nilai(e);
          if (v === null) continue;
          if (gps) g[tag] = v;
          else if (TAG[tag]) {
            var s = Array.isArray(v) ? v[0] : v;
            if (tag === 0x829A && s > 0 && s < 1) s = '1/' + Math.round(1 / s);
            else if (typeof s === 'number') s = Math.round(s * 100) / 100;
            if (s !== '') hasil.baris.push([TAG[tag], String(s)]);
          }
        } catch (err) { /* lewati tag yang rusak */ }
      }
      if (gps && g[2] && g[4]) {
        var derajat = function (x, arah) { var v = x[0] + (x[1] || 0) / 60 + (x[2] || 0) / 3600; return (arah === 'S' || arah === 'W' ? -v : v).toFixed(6); };
        hasil.gps = derajat(g[2], g[1]) + ', ' + derajat(g[4], g[3]);
      }
    }
    ifd(u32(4), false, 0);
  }

  function baca(a) {
    var h = { jenis: '', baris: [], gps: '', lain: [] };
    var d = new DataView(a.buffer);
    try {
      if (a[0] === 0xFF && a[1] === 0xD8) {
        h.jenis = 'image/jpeg';
        var i = 2;
        while (i + 4 <= a.length && a[i] === 0xFF && a[i + 1] !== 0xDA) {
          var n = (a[i + 2] << 8 | a[i + 3]) + 2;
          if (a[i + 1] === 0xE1 && teks(a, i + 4, 4) === 'Exif') tiff(a, i + 10, h);
          else if (a[i + 1] === 0xE1) h.lain.push('XMP');
          else if (a[i + 1] === 0xED) h.lain.push('IPTC');
          else if (a[i + 1] === 0xFE) h.lain.push('komentar');
          i += n;
        }
      } else if (teks(a, 1, 3) === 'PNG') {
        h.jenis = 'image/png';
        for (var p = 8; p + 12 <= a.length;) {
          var m = d.getUint32(p), j = teks(a, p + 4, 4);
          if (j === 'eXIf') tiff(a, p + 8, h);
          if (/^(tEXt|zTXt|iTXt)$/.test(j)) h.lain.push('teks PNG');
          if (j === 'tIME') h.lain.push('waktu ubah');
          p += m + 12;
        }
      } else if (teks(a, 0, 4) === 'RIFF' && teks(a, 8, 4) === 'WEBP') {
        h.jenis = 'image/webp';
        for (var q = 12; q + 8 <= a.length;) {
          var jn = teks(a, q, 4), pj = d.getUint32(q + 4, true);
          if (jn === 'EXIF') tiff(a, q + 8 + (teks(a, q + 8, 4) === 'Exif' ? 6 : 0), h);
          if (jn === 'XMP ') h.lain.push('XMP');
          q += 8 + pj + (pj & 1);
        }
      }
    } catch (e) { h.lain.push('sebagian data tidak terbaca'); }
    h.lain = h.lain.filter(function (x, i, s) { return s.indexOf(x) === i; });
    return h;
  }

  function el(tag, teksnya, kelas) { var e = document.createElement(tag); if (teksnya) e.textContent = teksnya; if (kelas) e.className = kelas; return e; }

  async function bersih(it) {
    // beri tipe sesuai isi file, bukan sesuai namanya
    var b = await M.metadata.bersihkan(new File([it.file], it.file.name, { type: it.info.jenis }));
    return { blob: b, nama: M.namaHasil(it.file.name, it.info.jenis, 'bersih') };
  }

  function kartu(it) {
    var li = it.li = el('li'), atas = el('div', '', 'kepala');
    var g = el('img'); g.src = it.url; g.alt = '';
    var judul = el('b', it.file.name || 'foto-tempel');
    var x = el('button', '×', 'ikon'); x.type = 'button'; x.setAttribute('aria-label', 'Hapus ' + judul.textContent);
    x.onclick = function () { URL.revokeObjectURL(it.url); li.remove(); daftar.splice(daftar.indexOf(it), 1); ringkas(); };
    atas.append(g, judul, x); li.append(atas);
    var i = it.info;
    if (i.gps) li.append(el('p', 'Foto ini menyimpan lokasi GPS: ' + i.gps, 'catatan awas'));
    if (i.baris.length) {
      var t = el('table');
      i.baris.forEach(function (r) { var tr = el('tr'), th = el('th', r[0]); th.scope = 'row'; tr.append(th, el('td', r[1])); t.append(tr); });
      li.append(t);
    }
    if (i.lain.length) li.append(el('p', 'Data lain: ' + i.lain.join(', '), 'redup'));
    if (!i.gps && !i.baris.length && !i.lain.length) li.append(el('p', 'Tidak ada data EXIF di foto ini.', 'redup'));
    var u = el('button', 'Unduh tanpa metadata', 'tombol'); u.type = 'button';
    u.onclick = async function () {
      try { var h = await bersih(it); M.unduh(h.blob, h.nama); }
      catch (e) { M.dialog('Gagal dibersihkan', 'Struktur file ini tidak bisa diproses.'); }
    };
    li.append(u);
    $('daftar').append(li);
  }

  function ringkas() {
    var n = daftar.length;
    $('ringkasan').textContent = n + ' foto diperiksa, ' + daftar.filter(function (x) { return x.info.gps; }).length + ' menyimpan lokasi';
    $('unduh-zip').hidden = n < 2;
    $('kerja').hidden = !n; $('unggah').hidden = !!n;
  }

  $('kosongkan').onclick = function () {
    daftar.forEach(function (x) { URL.revokeObjectURL(x.url); }); daftar = []; $('daftar').textContent = ''; ringkas();
  };
  $('unduh-zip').onclick = async function () {
    try {
      await M.muatSkrip('js/vendor/jszip.min.js');
      var zip = new window.JSZip(), pakai = {};
      for (var k = 0; k < daftar.length; k++) {
        var h = await bersih(daftar[k]), n = h.nama, i = 2;
        while (pakai[n.toLowerCase()]) n = h.nama.replace(/(\.\w+)$/, '-' + (i++) + '$1');
        pakai[n.toLowerCase()] = true; zip.file(n, h.blob);
      }
      M.unduh(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), 'mungilin-bersih.zip');
    } catch (e) { M.dialog('ZIP gagal dibuat', 'Coba unduh satu per satu.'); }
  };

  M.pasangUnggah({
    area: $('unggah'),
    saatFile: async function (files) {
      var lewat = 0;
      for (var i = 0; i < files.length && daftar.length < 50; i++) {
        var info = baca(new Uint8Array(await files[i].arrayBuffer()));
        if (!info.jenis) { lewat++; continue; }
        var it = { file: files[i], info: info, url: URL.createObjectURL(files[i]) };
        daftar.push(it); kartu(it);
      }
      ringkas();
      if (lewat) M.dialog('Sebagian file dilewati', 'Yang bisa diperiksa hanya JPG, PNG, dan WebP (' + lewat + ' file lain).');
    }
  });
})();
