(function () {
  var $ = function (id) { return document.getElementById(id); };
  var TINGKAT = { kuat: [96, 0.5], sedang: [120, 0.65], ringan: [150, 0.8] }; // [dpi, kualitas JPG]
  var file = null, url = null, nomor = 0, antre = Promise.resolve();

  function reset() {
    nomor++;
    if (url) URL.revokeObjectURL(url);
    url = null;
    $('unduh').hidden = true; $('mulai').hidden = false; $('mulai').disabled = false;
    $('status').textContent = file ? 'Ukuran asli ' + M.formatUkuran(file.size) : '';
    $('hemat').textContent = '';
  }

  async function kompres(n) {
    var doc = null, asal = file;
    try {
      doc = await M.pdf.buka(asal);
      if (doc.numPages > 200) throw new Error('banyak');
      await M.muatSkrip('js/vendor/pdf-lib.min.js');
      var baru = await window.PDFLib.PDFDocument.create(), t = TINGKAT[$('tingkat').value];
      for (var i = 1; i <= doc.numPages; i++) {
        if (n !== nomor) return;
        $('status').textContent = 'Halaman ' + i + ' dari ' + doc.numPages + '...';
        var r = await M.pdf.halaman(doc, i, t[0]);
        var jpg = await new Promise(function (ok, gagal) { r.kanvas.toBlob(function (b) { b ? ok(b) : gagal(new Error('memori')); }, 'image/jpeg', t[1]); });
        var img = await baru.embedJpg(await jpg.arrayBuffer());
        baru.addPage([r.lebarPt, r.tinggiPt]).drawImage(img, { x: 0, y: 0, width: r.lebarPt, height: r.tinggiPt });
        r.kanvas.width = 0;
      }
      var blob = new Blob([await baru.save()], { type: 'application/pdf' });
      if (n !== nomor) return;
      if (blob.size >= asal.size) {
        $('status').textContent = 'PDF ini sudah ringkas: hasil kompres ' + M.formatUkuran(blob.size) + ', tidak lebih kecil dari aslinya (' + M.formatUkuran(asal.size) + '). Pakai file asli, atau coba tingkat “Kuat”.';
        $('mulai').disabled = false;
        return;
      }
      url = URL.createObjectURL(blob);
      var a = $('unduh');
      a.href = url; a.download = (asal.name.replace(/\.pdf$/i, '') || 'dokumen') + '-kompres.pdf';
      a.hidden = false; $('mulai').hidden = true;
      $('status').textContent = M.formatUkuran(asal.size) + ' → ' + M.formatUkuran(blob.size) + ' ✓';
      $('hemat').textContent = 'Hemat ' + Math.min(99, Math.round((1 - blob.size / asal.size) * 100)) + '%';
      M.konfeti(a);
    } catch (e) {
      if (n !== nomor) return;
      $('status').textContent = 'Gagal.'; $('mulai').disabled = false;
      M.dialog('PDF tidak bisa dikompres', e.message === 'banyak' ? 'Batas saat ini 200 halaman.' : M.pdf.pesan(e));
    } finally { if (doc) doc.destroy(); }
  }

  $('mulai').onclick = function () {
    var n = ++nomor;
    $('mulai').disabled = true; $('status').textContent = 'Membuka PDF...';
    antre = antre.then(function () { return n === nomor ? kompres(n) : null; });
  };
  $('tingkat').onchange = reset;

  M.pasangUnggah({
    area: $('unggah'), alasanTolak: M.pdf.alasanTolak,
    saatFile: function (files) {
      file = files[0];
      $('unggah').hidden = true; $('kerja').hidden = false;
      $('nama-file').textContent = file.name;
      reset();
    }
  });
})();
