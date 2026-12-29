// Pembantu bersama untuk membaca PDF (PDF.js, dimuat saat dipakai).
M.pdf = (function () {
  var muat = null;
  function pustaka() {
    if (!muat) {
      muat = import(M.akar + 'js/vendor/pdfjs/pdf.min.mjs').then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = M.akar + 'js/vendor/pdfjs/pdf.worker.min.mjs';
        return lib;
      }).catch(function () { muat = null; throw new Error('muat'); });
    }
    return muat;
  }
  return {
    alasanTolak: function (f) {
      if (!/\.pdf$/i.test(f.name || '') && f.type !== 'application/pdf') return 'bukan file PDF';
      if (f.size > 100 * 1048576) return 'lebih dari 100 MB';
      return null;
    },
    buka: async function (file) {
      var lib = await pustaka();
      try {
        var doc = await lib.getDocument({
          data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false,
          standardFontDataUrl: M.akar + 'js/vendor/pdfjs/standard_fonts/'
        }).promise;
      } catch (e) { throw new Error(e && e.name === 'PasswordException' ? 'sandi' : 'rusak'); }
      return doc;
    },
    // Render satu halaman ke kanvas. Ukuran dibatasi supaya muat di memori HP.
    halaman: async function (doc, n, dpi) {
      var hal = await doc.getPage(n), dasar = hal.getViewport({ scale: 1 });
      var skala = Math.min(dpi / 72, Math.sqrt(16000000 / (dasar.width * dasar.height)));
      var v = hal.getViewport({ scale: skala }), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(v.width)); c.height = Math.max(1, Math.round(v.height));
      var x = c.getContext('2d');
      if (!x) throw new Error('memori');
      await hal.render({ canvasContext: x, viewport: v, background: '#fff' }).promise;
      hal.cleanup();
      return { kanvas: c, lebarPt: dasar.width, tinggiPt: dasar.height };
    },
    pesan: function (e) {
      return e.message === 'muat' ? 'Pustaka PDF gagal dimuat. Periksa koneksi.'
        : e.message === 'sandi' ? 'PDF ini dikunci kata sandi.'
        : e.message === 'rusak' ? 'File PDF rusak atau tidak bisa dibaca.'
        : 'Memori tidak cukup atau halaman tidak bisa diproses.';
    }
  };
})();
