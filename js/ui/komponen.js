// Pesan buatan sendiri (pengganti alert bawaan), toast, dan konfeti.
M.toast = function (pesan) {
  var lama = document.querySelector('.toast');
  if (lama) lama.remove();
  var el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = pesan;
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 4500);
};

M.dialog = function (judul, pesan) {
  var d = document.createElement('dialog');
  var h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button');
  h.textContent = judul; p.textContent = pesan;
  b.textContent = 'Mengerti'; b.className = 'tombol'; b.type = 'button';
  b.onclick = function () { d.close(); };
  d.onclose = function () { d.remove(); };
  d.append(h, p, b);
  document.body.appendChild(d);
  d.showModal();
};

M.konfeti = function (asal) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !asal.animate) return;
  var r = asal.getBoundingClientRect(), warna = ['#F3D3A0', '#A9C4F0', '#D3ADF0', '#F2A6CF', '#5B4FE0'];
  for (var i = 0; i < 24; i++) {
    var k = document.createElement('i');
    k.className = 'konfeti';
    k.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + r.top + 'px;background:' + warna[i % 5];
    document.body.appendChild(k);
    var dx = (Math.random() - .5) * 260, dy = -40 - Math.random() * 110;
    k.animate([
      { transform: 'translate(0,0)', opacity: 1 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(200deg)', opacity: 1, offset: .6 },
      { transform: 'translate(' + dx * 1.2 + 'px,' + (dy + 120) + 'px) rotate(400deg)', opacity: 0 }
    ], { duration: 900, easing: 'ease-out' }).onfinish = (function (el) { return function () { el.remove(); }; })(k);
  }
};
