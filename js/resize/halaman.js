(function () {
  var $ = function (id) { return document.getElementById(id); };
  // [nama, lebar, tinggi] - pas foto dihitung pada 300 dpi
  var PRESET = [
    ['Pas foto 2×3 cm (236×354)', 236, 354], ['Pas foto 3×4 cm (354×472)', 354, 472], ['Pas foto 4×6 cm (472×709)', 472, 709],
    ['Instagram persegi (1080×1080)', 1080, 1080], ['Instagram potret (1080×1350)', 1080, 1350], ['Story / Reels (1080×1920)', 1080, 1920],
    ['Thumbnail YouTube (1280×720)', 1280, 720], ['Full HD 1080p (1920×1080)', 1920, 1080]
  ];
  PRESET.forEach(function (p, i) { $('preset').add(new Option(p[0], i)); });
  $('preset').value = 3;

  function rencana(w, h) {
    var cara = $('cara').value, paskan = $('paskan').value, tw, th;
    if (cara === 'persen') {
      var s = Math.min(400, +$('persen').value) / 100;
      if (!(s > 0)) throw new Error('isi');
      return { w: w * s, h: h * s };
    }
    if (cara === 'preset') { tw = PRESET[$('preset').value][1]; th = PRESET[$('preset').value][2]; }
    else {
      tw = +$('lebar').value || 0; th = +$('tinggi').value || 0;
      if (!tw && !th) throw new Error('isi');
      if (!tw || !th) {
        // satu sisi kosong: ikuti rasio foto
        var k = tw ? tw / w : th / h;
        return { w: tw || w * k, h: th || h * k };
      }
      if (!$('kunci').checked) return { w: tw, h: th };
      paskan = 'dalam';
    }
    if (paskan === 'dalam') { var m = Math.min(tw / w, th / h); return { w: w * m, h: h * m }; }
    var f = paskan === 'potong' ? Math.max(tw / w, th / h) : Math.min(tw / w, th / h);
    return { w: tw, h: th, gw: w * f, gh: h * f };
  }

  async function proses(file) {
    var sumber = await M.kompres.buka(file);
    try {
      var p = rencana(sumber.lebar, sumber.tinggi);
      var w = Math.max(1, Math.round(p.w)), h = Math.max(1, Math.round(p.h));
      if (w * h > 40000000) throw new Error('memori');
      var tipe = M.kompres.tipeHasil(file, 'asli');
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d');
      if (tipe === 'image/jpeg' || $('paskan').value === 'muat' && p.gw) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
      x.imageSmoothingQuality = 'high';
      var gw = p.gw || w, gh = p.gh || h;
      x.drawImage(sumber.img, (w - gw) / 2, (h - gh) / 2, gw, gh);
      return { blob: await M.keFile(c, tipe, 0.92), tipe: tipe, lebar: w, tinggi: h };
    } finally { URL.revokeObjectURL(sumber.url); }
  }

  var alat = M.halamanAlat({ akhiran: 'ukuran', proses: proses });
  function tampil() {
    var cara = $('cara').value;
    $('blok-preset').hidden = cara !== 'preset';
    $('blok-piksel').hidden = cara !== 'piksel';
    $('blok-persen').hidden = cara !== 'persen';
    $('blok-paskan').hidden = cara !== 'preset';
  }
  ['cara', 'preset', 'lebar', 'tinggi', 'kunci', 'persen', 'paskan'].forEach(function (id) {
    $(id).addEventListener(id === 'lebar' || id === 'tinggi' || id === 'persen' ? 'input' : 'change', function () { tampil(); alat.ulang(); });
  });
  tampil();
})();
