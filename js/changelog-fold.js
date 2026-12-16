/* 更新日志折叠交互：目录点击展开 + 滚动高亮（只内联进 /changelog/） */
(function () {
  'use strict';
  var fold = document.querySelector('.cl-fold');
  if (!fold) return;

  var toc = fold.querySelector('.cl-toc');
  var links = [].slice.call(fold.querySelectorAll('.cl-toc-item'));
  var days = [].slice.call(fold.querySelectorAll('.cl-day'));
  if (!links.length || !days.length) return;

  function setActive(id) {
    links.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-target') === id);
    });
  }

  // 点目录：先展开对应日期，再平滑滚过去
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('data-target');
      var day = document.getElementById(id);
      if (!day) return;
      e.preventDefault();
      day.open = true;
      setActive(id);
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      day.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.innerWidth <= 768 && toc) toc.scrollLeft = a.offsetLeft - 10;
    });
  });

  // 滚动高亮：找出视口顶部最接近的那一天
  var ticking = false;
  function onScroll() {
    var best = days[0];
    var line = 120;
    for (var i = 0; i < days.length; i++) {
      var top = days[i].getBoundingClientRect().top;
      if (top <= line) best = days[i];
    }
    setActive(best.id);
    if (window.innerWidth <= 768 && toc) {
      var item = fold.querySelector('.cl-toc-item[data-target="' + best.id + '"]');
      if (item && (item.offsetLeft < toc.scrollLeft || item.offsetLeft > toc.scrollLeft + toc.clientWidth - 60)) {
        toc.scrollLeft = item.offsetLeft - 10;
      }
    }
  }
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });

  // 带 hash 打开时，把目标日期展开
  function openFromHash() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (id.indexOf('cl-') !== 0) return;
    var day = document.getElementById(id);
    if (day) day.open = true;
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
  onScroll();
})();
