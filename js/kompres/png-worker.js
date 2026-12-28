// Kompres PNG di Web Worker supaya halaman tidak macet.
self.window = self;
importScripts('../vendor/pako.min.js', '../vendor/upng.js');
self.onmessage = function (e) {
  try {
    var d = e.data;
    var hasil = self.UPNG.encode([d.buffer], d.lebar, d.tinggi, d.warna);
    self.postMessage({ id: d.id, hasil: hasil }, [hasil]);
  } catch (err) {
    self.postMessage({ id: e.data.id, galat: String(err) });
  }
};
