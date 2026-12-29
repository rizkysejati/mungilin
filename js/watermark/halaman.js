(function () {
  var $ = function (id) { return document.getElementById(id); };
  var logo = null; // Image

  function cap(teks, warna) {
    // gambar tulisan ke kanvas sendiri supaya diperlakukan sama seperti logo
    var c = document.createElement('canvas'), x = c.getContext('2d'), huruf = 'bold 200px system-ui, sans-serif';
    x.font = huruf;
    c.width = Math.ceil(x.measureText(teks).width) + 40; c.height = 260;
    x = c.getContext('2d');
    x.font = huruf; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10;
    x.fillStyle = warna; x.fillText(teks, 20, 135);
    return c;
  }

  function tulisan() {
    if ($('jenis').value === 'teks') return $('teks').value.trim();
    var k = $('keperluan').value.trim();
    return k ? 'HANYA UNTUK ' + k.toUpperCase() : '';
  }

  // Nilai bawaan yang pas untuk salinan dokumen.
  function presetKtp() {
    $('ulang').checked = true; $('ukuran').value = 55; $('tembus').value = 45; $('warna').value = '#d61f1f';
  }

  function tempel(x, w, h) {
    var tanda = $('jenis').value === 'logo' ? logo : (tulisan() ? cap(tulisan(), $('warna').value) : null);
    if (!tanda) throw new Error('isi');
    var tw = w * $('ukuran').value / 100, th = tw * (tanda.height || 1) / (tanda.width || 1);
    if (th > h * 0.9) { tw *= h * 0.9 / th; th = h * 0.9; }
    x.globalAlpha = $('tembus').value / 100;
    if ($('ulang').checked) {
      var jx = tw * 1.4, jy = Math.max(th * 2.5, h / 12), r = Math.hypot(w, h) / 2;
      x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 6);
      for (var y = -r, baris = 0; y < r; y += jy, baris++)
        for (var px = -r - (baris % 2) * jx / 2; px < r; px += jx) x.drawImage(tanda, px, y, tw, th);
      x.restore();
    } else {
      var pos = $('posisi').value.split(','), tepi = Math.min(w, h) * 0.03;
      var ruangX = w - tw, ruangY = h - th;
      var letak = function (i, ruang) { return i === '0' ? Math.min(tepi, ruang) : i === '1' ? ruang / 2 : Math.max(0, ruang - tepi); };
      x.drawImage(tanda, letak(pos[0], ruangX), letak(pos[1], ruangY), tw, th);
    }
    x.globalAlpha = 1;
  }

  async function proses(file) {
    var sumber = await M.kompres.buka(file);
    try {
      var w = sumber.lebar, h = sumber.tinggi, tipe = M.kompres.tipeHasil(file, 'asli');
      if (w * h > 40000000) throw new Error('memori');
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d');
      if (tipe === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
      x.drawImage(sumber.img, 0, 0, w, h);
      tempel(x, w, h);
      return { blob: await M.keFile(c, tipe, 0.92), tipe: tipe, lebar: w, tinggi: h };
    } finally { URL.revokeObjectURL(sumber.url); }
  }

  var alat = M.halamanAlat({ akhiran: 'watermark', proses: proses });
  function tampil() {
    $('blok-teks').hidden = $('jenis').value !== 'teks';
    $('blok-ktp').hidden = $('jenis').value !== 'ktp';
    $('blok-logo').hidden = $('jenis').value !== 'logo';
    $('blok-posisi').hidden = $('ulang').checked;
    $('nilai-ukuran').textContent = $('ukuran').value;
    $('nilai-tembus').textContent = $('tembus').value;
  }
  $('jenis').addEventListener('change', function () { if (this.value === 'ktp') presetKtp(); });
  if (new URLSearchParams(location.search).get('preset') === 'ktp') { $('jenis').value = 'ktp'; presetKtp(); }
  ['jenis', 'teks', 'keperluan', 'warna', 'ukuran', 'tembus', 'ulang', 'posisi'].forEach(function (id) {
    $(id).addEventListener('input', function () { tampil(); alat.ulang(); });
  });
  $('logo').onchange = async function () {
    if (!this.files[0]) return;
    try {
      var s = await M.kompres.buka(this.files[0]);
      logo = s.img; alat.ulang();
    } catch (e) { M.dialog('Logo tidak bisa dibuka', 'Pakai file PNG, JPG, atau WebP.'); }
  };
  tampil();
})();
