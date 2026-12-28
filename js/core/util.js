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

M.simpanan = {
  baca: function (kunci, bawaan) {
    try { return Object.assign({}, bawaan, JSON.parse(localStorage.getItem(kunci) || '{}')); }
    catch (e) { return Object.assign({}, bawaan); }
  },
  tulis: function (kunci, nilai) { try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch (e) {} },
  hapus: function (kunci) { try { localStorage.removeItem(kunci); } catch (e) {} }
};
