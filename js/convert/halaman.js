(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!M.kompres.bisaWebP) $('format').querySelector('[value="image/webp"]').remove();

  async function proses(file) {
    var sumber = await M.kompres.buka(file);
    try {
      var tipe = $('format').value, w = sumber.lebar, h = sumber.tinggi;
      if (w * h > 40000000) throw new Error('memori');
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d');
      if (tipe === 'image/jpeg') { x.fillStyle = $('latar').value; x.fillRect(0, 0, w, h); }
      x.drawImage(sumber.img, 0, 0, w, h);
      return { blob: await M.keFile(c, tipe, $('mutu').value / 100), tipe: tipe, lebar: w, tinggi: h };
    } finally { URL.revokeObjectURL(sumber.url); }
  }

  var alat = M.halamanAlat({ akhiran: 'format', proses: proses });
  function tampil() {
    $('blok-mutu').hidden = $('format').value === 'image/png';
    $('blok-latar').hidden = $('format').value !== 'image/jpeg';
    $('nilai-mutu').textContent = $('mutu').value;
  }
  ['format', 'mutu', 'latar'].forEach(function (id) {
    $(id).addEventListener('input', function () { tampil(); alat.ulang(); });
  });
  tampil();
})();
