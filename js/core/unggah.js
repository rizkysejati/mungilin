// Komponen unggah bersama: klik, kamera, seret-lepas, tempel. Dipakai semua alat.
M.pasangUnggah = function (opsi) {
  var area = opsi.area;

  function terima(daftar) {
    var file = Array.prototype.slice.call(daftar || []);
    if (!file.length) return;
    var f = file[0];
    var nama = (f.name || '').toLowerCase();
    if (/\.(heic|heif)$/.test(nama) || /hei[cf]/.test(f.type)) {
      return M.dialog('HEIC belum didukung', 'Foto HEIC (iPhone) akan didukung di versi berikutnya. Sementara, ubah dulu ke JPG, atau di iPhone pilih Pengaturan > Kamera > Format > Paling Kompatibel.');
    }
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif|bmp|avif|svg)$/.test(nama)) {
      return M.dialog('Format tidak didukung', 'Pilih file gambar, misalnya JPG, PNG, atau WebP.');
    }
    if (f.size > 60 * 1048576) {
      return M.dialog('File terlalu besar', 'Batas saat ini 60 MB per foto supaya peramban tidak kehabisan memori.');
    }
    if (file.length > 1) M.toast('Untuk sekarang satu foto dulu. Banyak sekaligus hadir di versi 2.');
    opsi.saatFile(f);
  }

  document.querySelectorAll('input[type=file]').forEach(function (input) {
    input.addEventListener('change', function () { terima(input.files); input.value = ''; });
  });
  ['dragenter', 'dragover'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); area.classList.add('seret'); });
  });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) area.classList.remove('seret'); });
  document.addEventListener('drop', function (e) {
    e.preventDefault(); area.classList.remove('seret');
    terima(e.dataTransfer && e.dataTransfer.files);
  });
  document.addEventListener('paste', function (e) {
    var f = e.clipboardData && e.clipboardData.files;
    if (f && f.length) { e.preventDefault(); terima(f); }
  });
};
