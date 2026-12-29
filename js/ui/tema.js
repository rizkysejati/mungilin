// Mode gelap/terang. Dimuat di <head> supaya tidak berkedip.
(function () {
  var simpan = null;
  try { simpan = localStorage.getItem('mungilin-tema'); } catch (e) {}
  var gelap = simpan ? simpan === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches;
  var akar = document.documentElement;
  akar.dataset.modeTema = gelap ? 'gelap' : 'terang';
  document.addEventListener('click', function (e) {
    if (!e.target.closest('button[data-tema]')) return;
    var baru = akar.dataset.modeTema === 'gelap' ? 'terang' : 'gelap';
    akar.dataset.modeTema = baru;
    try { localStorage.setItem('mungilin-tema', baru); } catch (err) {}
  });
})();

// Daftarkan service worker supaya bisa dipasang dan dipakai offline.
if ('serviceWorker' in navigator) {
  (function () {
    var sw = document.currentScript.src.replace(/js\/ui\/tema\.js.*$/, 'sw.js');
    addEventListener('load', function () { navigator.serviceWorker.register(sw).catch(function () {}); });
  })();
}
