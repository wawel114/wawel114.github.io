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
  var decBtn = document.getElementById('alb-lb-dec');
  var secret = document.getElementById('alb-lb-secret');
  var secretVal = document.getElementById('alb-lb-secret-val');
  var copyBtn = document.getElementById('alb-lb-copy');
  var cur = 0;

  function clearSecret() {
    secret.hidden = true;
    secretVal.textContent = '';
    if (decBtn) { decBtn.textContent = '解密查看'; decBtn.className = 'alb-lb-dec'; }
  }

  function show(i) {
    cur = (i + items.length) % items.length;
    var it = items[cur];
    img.src = it.url;
    img.alt = it.label;
    nameEl.textContent = it.label;
    dl.href = it.url;
    dl.setAttribute('download', it.name);
    clearSecret();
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

  // 解密：把当前这张图读成密码本，成功就显示明文，失败给提示
  if (decBtn) {
    decBtn.addEventListener('click', async function () {
      if (!window.PWCore || !window.PW_POS_B64) {
        secretVal.textContent = '解密组件没加载出来，刷新页面再试。';
        secretVal.className = 'alb-lb-secret-val err';
        secret.hidden = false;
        return;
      }
      decBtn.disabled = true;
      decBtn.textContent = '读取中…';
      try {
        var it = items[cur];
        var image = new Image();
        image.src = it.url;
        if (!image.complete) {
          await new Promise(function (res, rej) {
            image.onload = res;
            image.onerror = function () { rej(new Error('图片加载失败')); };
          });
        }
        var ctx = window.PWCore.toCanvas512(image);
        var pass = window.PWCore.read(ctx);
        secretVal.textContent = pass;
        secretVal.className = 'alb-lb-secret-val';
        secret.hidden = false;
        decBtn.textContent = '已解出';
      } catch (e) {
        secretVal.textContent = '读不出来。这张得是密码本生成的 512×512 PNG 原图，压缩或截图过的都不行。';
        secretVal.className = 'alb-lb-secret-val err';
        secret.hidden = false;
        decBtn.textContent = '解密查看';
      } finally {
        decBtn.disabled = false;
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = secretVal.textContent;
      if (!text) return;
      var done = function () { copyBtn.textContent = '已复制'; setTimeout(function () { copyBtn.textContent = '复制'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { copyBtn.textContent = '复制失败'; });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); }
        catch (e) { copyBtn.textContent = '复制失败'; }
        document.body.removeChild(ta);
      }
    });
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
