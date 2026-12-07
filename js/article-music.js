/* 文章音乐播放器逻辑：只由 article-music.js 构建脚本内联注入到标注 music 的文章页 */
(function () {
  'use strict';
  var box = document.querySelector('.article-music-player');
  if (!box) return;
  var audio = box.querySelector('audio');
  var btn = box.querySelector('.am-play');
  var bar = box.querySelector('.am-bar');
  var progress = box.querySelector('.am-progress');
  var timeEl = box.querySelector('.am-time');
  var loopBtn = box.querySelector('.am-loop');
  if (!audio) return;

  function fmt(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    var m = Math.floor(s / 60);
    var sec = Math.floor(s % 60);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  function syncTime() {
    timeEl.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    var pct = audio.duration ? (audio.currentTime / audio.duration * 100) : 0;
    bar.style.width = pct + '%';
  }

  function setPlaying(on) {
    btn.textContent = on ? '❚❚' : '▶';
    btn.setAttribute('aria-label', on ? '暂停' : '播放');
  }

  // 点按钮播放/暂停：必须由用户手势触发，手机浏览器才允许出声
  btn.addEventListener('click', function () {
    if (audio.paused) {
      var p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          var e = document.createElement('span');
          e.className = 'am-error';
          e.textContent = '点击播放失败，请再点一次';
          box.appendChild(e);
          setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 3000);
        });
      }
    } else {
      audio.pause();
    }
  });

  audio.addEventListener('play', function () { setPlaying(true); });
  audio.addEventListener('pause', function () { setPlaying(false); });
  audio.addEventListener('ended', function () { setPlaying(false); });
  audio.addEventListener('timeupdate', syncTime);
  audio.addEventListener('loadedmetadata', syncTime);
  audio.addEventListener('error', function () {
    var e = document.createElement('span');
    e.className = 'am-error';
    e.textContent = '音频加载失败';
    box.appendChild(e);
  });

  // 点进度条跳转
  progress.addEventListener('click', function (ev) {
    if (!audio.duration) return;
    var r = progress.getBoundingClientRect();
    var ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    audio.currentTime = ratio * audio.duration;
    syncTime();
  });

  // 循环开关
  function syncLoop() {
    loopBtn.classList.toggle('on', audio.loop);
    loopBtn.setAttribute('aria-label', audio.loop ? '关闭循环' : '开启循环');
  }
  loopBtn.addEventListener('click', function () {
    audio.loop = !audio.loop;
    syncLoop();
  });
  syncLoop();

  // 切走页面自动暂停，避免离开文章还在响
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && !audio.paused) audio.pause();
  });

  // 离开页面（含 pjax 换页）也暂停
  window.addEventListener('pagehide', function () {
    if (!audio.paused) audio.pause();
  });

  syncTime();
})();
