// Komponen unggah bersama: klik, kamera, seret-lepas, tempel. Dipakai semua alat.
M.pasangUnggah = function (opsi) {
  var area = opsi.area;

  function alasanTolak(f) {
    var nama = (f.name || '').toLowerCase();
    if (/\.(heic|heif)$/.test(nama) || /hei[cf]/.test(f.type)) return 'HEIC belum didukung (hadir di versi 3)';
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif|bmp|avif|svg)$/.test(nama)) return 'bukan format gambar yang didukung';
    if (f.size > 60 * 1048576) return 'lebih dari 60 MB';
    return null;
  }

  function terima(daftar) {
    var lolos = [], tolak = [];
    Array.prototype.forEach.call(daftar || [], function (f) {
      var a = alasanTolak(f);
      if (a) tolak.push((f.name || 'file') + ': ' + a); else lolos.push(f);
    });
    if (tolak.length) M.dialog('Sebagian file dilewati', tolak.slice(0, 5).join('; ') + (tolak.length > 5 ? '; dan ' + (tolak.length - 5) + ' lainnya' : ''));
    if (lolos.length) opsi.saatFile(lolos);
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
