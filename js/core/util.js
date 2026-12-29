window.M = window.M || {};
M.akar = document.currentScript.src.replace(/js\/core\/util\.js.*$/, '');

M.formatUkuran = function (b) {
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
  return (b / 1048576).toFixed(2) + ' MB';
};

M.namaHasil = function (nama, tipe, akhiran) {
  var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[tipe];
  var dasar = (nama || 'foto').replace(/\.[^.]*$/, '') || 'foto';
  return dasar + '-' + (akhiran || 'kompres') + '.' + ext;
};

M.muatSkrip = function (jalur) {
  M.termuat = M.termuat || {};
  return M.termuat[jalur] || (M.termuat[jalur] = new Promise(function (ok, gagal) {
    var s = document.createElement('script');
    s.src = M.akar + jalur; s.onload = ok;
    s.onerror = function () { s.remove(); delete M.termuat[jalur]; gagal(new Error('muat')); };
    document.head.appendChild(s);
  }));
};

M.unduh = function (blob, nama) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
};

M.simpanan = {
  baca: function (kunci, bawaan) {
    try { return Object.assign({}, bawaan, JSON.parse(localStorage.getItem(kunci) || '{}')); }
    catch (e) { return Object.assign({}, bawaan); }
  },
  tulis: function (kunci, nilai) { try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch (e) {} },
  hapus: function (kunci) { try { localStorage.removeItem(kunci); } catch (e) {} }
};
