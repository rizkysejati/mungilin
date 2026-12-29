(function () {
  var $ = function (id) { return document.getElementById(id); };
  var file = null, hasil = [], nomor = 0, antre = Promise.resolve(), MAKS = 100;

  function bersih() {
    hasil.forEach(function (h) { URL.revokeObjectURL(h.url); });
    hasil = []; $('daftar').textContent = ''; $('unduh-zip').disabled = true;
  }

  function jalankan() {
    var n = ++nomor;
    bersih();
    $('status').textContent = 'Membuka PDF...';
    antre = antre.then(async function () {
      if (n !== nomor) return;
      var doc = null;
      try {
        doc = await M.pdf.buka(file);
        var total = Math.min(doc.numPages, MAKS), tipe = $('format').value;
        var dasar = file.name.replace(/\.pdf$/i, '') || 'dokumen';
        for (var i = 1; i <= total && n === nomor; i++) {
          $('status').textContent = 'Halaman ' + i + ' dari ' + total + '...';
          var r = await M.pdf.halaman(doc, i, +$('dpi').value);
          var blob = await new Promise(function (ok, gagal) { r.kanvas.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, tipe, 0.9); });
          if (n !== nomor) break;
          tambah(blob, dasar + '-halaman-' + i + (tipe === 'image/png' ? '.png' : '.jpg'), r.kanvas, i);
          r.kanvas.width = 0;
        }
        if (n === nomor) {
          $('status').textContent = total + ' halaman selesai ✓' + (doc.numPages > MAKS ? ' (dibatasi ' + MAKS + ' dari ' + doc.numPages + ')' : '');
          $('unduh-zip').disabled = false;
        }
      } catch (e) {
        if (n === nomor) { $('status').textContent = 'Gagal.'; M.dialog('PDF tidak bisa diproses', M.pdf.pesan(e)); }
      } finally { if (doc) doc.destroy(); }
    });
  }

  function tambah(blob, nama, kanvas, i) {
    var url = URL.createObjectURL(blob);
    hasil.push({ blob: blob, nama: nama, url: url });
    var li = document.createElement('li'), g = document.createElement('img');
    g.src = url; g.alt = 'Halaman ' + i;
    var t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = 'Halaman ' + i;
    s.textContent = kanvas.width + '×' + kanvas.height + ' · ' + M.formatUkuran(blob.size);
    t.append(b, s);
    var a = document.createElement('a');
    a.className = 'tombol'; a.href = url; a.download = nama; a.textContent = 'Unduh';
    li.append(g, t, a);
    $('daftar').appendChild(li);
  }

  $('unduh-zip').onclick = async function () {
    try {
      await M.muatSkrip('js/vendor/jszip.min.js');
      var zip = new window.JSZip();
      hasil.forEach(function (h) { zip.file(h.nama, h.blob); });
      M.unduh(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), 'mungilin-halaman.zip');
    } catch (e) { M.dialog('ZIP gagal dibuat', 'Periksa koneksi atau unduh satu per satu.'); }
  };
  $('format').onchange = $('dpi').onchange = function () { if (file) jalankan(); };

  M.pasangUnggah({
    area: $('unggah'), alasanTolak: M.pdf.alasanTolak,
    saatFile: function (files) {
      if (files.length > 1) M.toast('Satu PDF dulu ya.');
      file = files[0];
      $('unggah').hidden = true; $('kerja').hidden = false;
      jalankan();
    }
  });
})();
