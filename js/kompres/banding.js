// Pembanding geser sebelum/sesudah dengan zoom.
M.banding = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var kotak = $('kotak-banding'), isi = $('isi-banding'), geser = $('geser'), zoom = 1, tarik = null;

  // Bagian foto yang terlihat di dalam kotak (foto tegak tidak selebar kotaknya).
  function terlihat() {
    var k = kotak.getBoundingClientRect(), f = isi.getBoundingClientRect();
    var kiri = Math.max(f.left, k.left), kanan = Math.min(f.right, k.left + kotak.clientWidth);
    return { kiri: kiri, lebar: Math.max(0, kanan - kiri), awalFoto: f.left };
  }
  function perbarui() {
    var t = terlihat();
    var x = t.kiri - t.awalFoto + t.lebar * geser.value / 100;
    var lebar = isi.offsetWidth, ada = $('gambar-hasil').hasAttribute('src');
    $('gambar-asli').style.clipPath = ada ? 'inset(0 ' + Math.max(0, lebar - x) + 'px 0 0)' : 'none';
    $('gambar-hasil').style.clipPath = 'inset(0 0 0 ' + x + 'px)';
    $('garis').style.left = x + 'px';
    $('garis').hidden = !ada;
  }
  // Ukuran isi mengikuti rasio foto agar kedua versi pas bertumpuk.
  function ukur() {
    var w = +isi.dataset.w || 4, h = +isi.dataset.h || 3;
    var s = Math.min(kotak.clientWidth / w, kotak.clientHeight / h) * zoom;
    isi.style.width = w * s + 'px';
    isi.style.height = h * s + 'px';
    perbarui();
  }
  function dariPointer(e) {
    var t = terlihat();
    if (!t.lebar) return;
    geser.value = Math.max(0, Math.min(100, (e.clientX - t.kiri) / t.lebar * 100));
    perbarui();
  }
  kotak.addEventListener('pointerdown', function (e) {
    tarik = { x: e.clientX, y: e.clientY, l: kotak.scrollLeft, t: kotak.scrollTop };
    if (zoom === 1) dariPointer(e);
  });
  addEventListener('pointermove', function (e) {
    if (!tarik) return;
    if (zoom === 1) dariPointer(e);
    else if (e.pointerType === 'mouse') { kotak.scrollLeft = tarik.l - (e.clientX - tarik.x); kotak.scrollTop = tarik.t - (e.clientY - tarik.y); }
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { tarik = null; }); });
  kotak.addEventListener('scroll', perbarui);
  geser.addEventListener('input', perbarui);
  addEventListener('resize', ukur);
  document.querySelectorAll('[data-zoom]').forEach(function (b) {
    b.onclick = function () {
      zoom = +b.dataset.zoom;
      document.querySelectorAll('[data-zoom]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      kotak.classList.toggle('diperbesar', zoom > 1);
      ukur();
      kotak.scrollLeft = (isi.offsetWidth - kotak.clientWidth) / 2;
      kotak.scrollTop = (isi.offsetHeight - kotak.clientHeight) / 2;
      perbarui();
    };
  });
  return {
    ukuran: function (w, h) { isi.dataset.w = w; isi.dataset.h = h; ukur(); },
    perbarui: perbarui
  };
})();
