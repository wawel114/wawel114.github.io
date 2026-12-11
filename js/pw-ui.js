/* 图片密码本页面 UI 逻辑（由 page 生成器内联，仅该页加载） */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('pw-tab-write')) return; // 不在密码本页面
  var aPngUrl = null; // a.png 只在内存里暂存，保存后立即清空，不留在页面上

  function setMsg(id, text, isErr) {
    var el = $(id);
    el.textContent = text;
    el.className = 'pw-msg' + (isErr ? ' err' : '');
  }

  var tabs = [
    ['pw-tab-write', 'pw-panel-write'],
    ['pw-tab-read', 'pw-panel-read'],
    ['pw-tab-album', 'pw-panel-album']
  ];
  function activate(target) {
    tabs.forEach(function (t) {
      var on = t[0] === target;
      $(t[0]).classList.toggle('on', on);
      $(t[1]).classList.toggle('on', on);
    });
  }
  tabs.forEach(function (t) {
    $(t[0]).onclick = function () { activate(t[0]); };
  });

  // 从旧相册地址跳过来时带 #pw-album，自动切到相册 tab
  if (location.hash === '#pw-album') activate('pw-tab-album');

  $('pw-btn-write').onclick = async function () {
    var file = $('pw-file-write').files[0];
    var pass = $('pw-pass').value;
    if (!file || !pass) { setMsg('pw-msg-write', '先选一张图，并填上密码', true); return; }
    $('pw-btn-write').disabled = true;
    setMsg('pw-msg-write', '生成中…');
    try {
      var img = await PWCore.loadImageFromFile(file);
      var ctx = PWCore.toCanvas512(img);
      PWCore.embed(ctx, pass);
      var aUrl = PWCore.canvasToDataURL(ctx.canvas);
      var colors = PWCore.pickColors(ctx);
      var bCanvas = PWCore.renderB(pass, colors.dark, colors.light);
      var bUrl = PWCore.canvasToDataURL(bCanvas);

      aPngUrl = aUrl;
      $('pw-b').src = bUrl; $('pw-b-dl').href = bUrl;
      $('pw-a-save').disabled = false;
      $('pw-a-save-wrap').style.display = 'block';
      $('pw-grid-write').style.display = 'grid';
      setMsg('pw-msg-write', '好了。');
    } catch (e) {
      setMsg('pw-msg-write', '出错：' + (e && e.message ? e.message : e), true);
    } finally {
      $('pw-btn-write').disabled = false;
    }
  };

  // a.png 不自动保存、不驻留在页面上：点按钮先问一句，再走系统另存为 / 下载。
  $('pw-a-save').onclick = async function () {
    if (!aPngUrl) return;
    if (!window.confirm('保存 a.png？')) return;
    $('pw-a-save').disabled = true;
    try {
      var blob = await (await fetch(aPngUrl)).blob();
      var saved = false;
      if (window.showSaveFilePicker) {
        try {
          var handle = await window.showSaveFilePicker({
            suggestedName: 'a.png',
            types: [{ description: 'PNG 图片', accept: { 'image/png': ['.png'] } }]
          });
          var writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          saved = true;
        } catch (e) {
          if (e && e.name === 'AbortError') return; // 用户取消，保留按钮让他再点
        }
      }
      if (!saved) {
        var link = document.createElement('a');
        link.href = aPngUrl;
        link.download = 'a.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      aPngUrl = null;
      $('pw-a-save-wrap').style.display = 'none';
      setMsg('pw-msg-write', '已保存。');
    } catch (e) {
      $('pw-a-save').disabled = false;
      setMsg('pw-msg-write', '保存失败：' + (e && e.message ? e.message : e), true);
    }
  };

  $('pw-btn-read').onclick = async function () {
    var file = $('pw-file-read').files[0];
    if (!file) { setMsg('pw-msg-read', '先选你的 a.png', true); return; }
    $('pw-btn-read').disabled = true;
    setMsg('pw-msg-read', '读取中…');
    try {
      var img = await PWCore.loadImageFromFile(file);
      var ctx = PWCore.toCanvas512(img);
      var pass = PWCore.read(ctx);
      $('pw-pwbox').textContent = pass;
      $('pw-pwbox').style.display = 'block';
      var colors = PWCore.pickColors(ctx);
      var bCanvas = PWCore.renderB(pass, colors.dark, colors.light);
      var bUrl = PWCore.canvasToDataURL(bCanvas);
      $('pw-b-read').src = bUrl; $('pw-b-read-dl').href = bUrl;
      $('pw-grid-read').style.display = 'grid';
      setMsg('pw-msg-read', '读出来了。');
    } catch (e) {
      setMsg('pw-msg-read', '出错：' + (e && e.message ? e.message : e), true);
    } finally {
      $('pw-btn-read').disabled = false;
    }
  };
})();
