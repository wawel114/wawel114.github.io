/* 相册页灯箱交互（由 album-page.js 内联，只在 /album/ 加载） */
(function () {
  'use strict';
  var dataEl = document.getElementById('alb-data');
  if (!dataEl) return; // 空相册，没有灯箱
  var items;
  try { items = JSON.parse(dataEl.textContent); }
  catch (e) { return; }
  if (!items || !items.length) return;

  var box = document.getElementById('alb-lightbox');
  var img = document.getElementById('alb-lb-img');
  var nameEl = document.getElementById('alb-lb-name');
  var dl = document.getElementById('alb-lb-dl');
  var cur = 0;

  function show(i) {
    cur = (i + items.length) % items.length;
    var it = items[cur];
    img.src = it.url;
    img.alt = it.label;
    nameEl.textContent = it.label;
    dl.href = it.url;
    dl.setAttribute('download', it.name);
  }

  function open(i) {
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function close() {
    box.hidden = true;
    img.src = '';
    document.body.style.overflow = '';
  }

  var cards = document.querySelectorAll('.alb-card');
  for (var n = 0; n < cards.length; n++) {
    (function (idx) {
      cards[idx].addEventListener('click', function () { open(idx); });
    })(n);
  }

  document.getElementById('alb-lb-close').addEventListener('click', close);
  document.getElementById('alb-lb-prev').addEventListener('click', function () { show(cur - 1); });
  document.getElementById('alb-lb-next').addEventListener('click', function () { show(cur + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
  });
})();
