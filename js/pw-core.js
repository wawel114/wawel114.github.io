/*
 * 图片密码本 · 纯前端核心
 * ------------------------------------------------------------------
 * 从桌面工具 core.py 原样移植，常量由 pw-constants.js 提供（同源导出）。
 * 所有运算都在浏览器本地完成，图片和密码不上传任何服务器。
 * 只实现写入 / 读取；GIF 动画和色块拼字属于炫技，未移植。
 *
 * 互通保证：a.png 的位布局、SALT、POSITIONS、KEYSTREAM 与桌面工具完全一致，
 * 桌面工具生成的 a.png 能在网页读出，网页生成的 a.png 也能在桌面工具读出。
 * 前提：a.png 必须是 512×512 的 PNG，不能被压缩、截图或转格式。
 * ------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  var SIDE = 512;

  // base64 → Uint8Array
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  var posBytes = b64ToBytes(global.PW_POS_B64 || '');
  var ksBytes = b64ToBytes(global.PW_KS_B64 || '');
  // 每项 3 字节（位置最大 262143，需 18 位，2 字节存不下）
  var POSITIONS = new Uint32Array(Math.floor(posBytes.length / 3));
  for (var p = 0; p < POSITIONS.length; p++) {
    POSITIONS[p] = (posBytes[p * 3] << 16) | (posBytes[p * 3 + 1] << 8) | posBytes[p * 3 + 2];
  }
  var KEYSTREAM = ksBytes;

  // 字符串 ↔ UTF-8 字节（TextEncoder/Decoder，现代浏览器都支持）
  function utf8Encode(s) { return new TextEncoder().encode(s); }
  function utf8Decode(bytes) { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }

  /**
   * 把 Image / ImageBitmap / File 画成 512×512 的 RGB 像素数组
   * Python canonical：非正方形先中心裁剪成正方形，再缩放；正方形直接缩放。
   * 浏览器用 canvas 缩放，算法与 LANCZOS 不同，但只影响观感，不影响位的读写。
   */
  function toCanvas512(img) {
    var srcW = img.naturalWidth || img.width;
    var srcH = img.naturalHeight || img.height;
    var sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcW !== srcH) {
      var s = Math.min(srcW, srcH);
      sx = Math.floor((srcW - s) / 2);
      sy = Math.floor((srcH - s) / 2);
      sw = s; sh = s;
    }
    var cv = document.createElement('canvas');
    cv.width = SIDE; cv.height = SIDE;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    // 先填不透明白底再画图：避免透明像素经 Canvas 预乘 alpha 后 RGB 失真，
    // 与桌面工具 PIL convert('RGB') 丢弃 alpha 的行为对齐。
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, SIDE, SIDE);
    return ctx;
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片加载失败')); };
      img.src = url;
    });
  }

  /** 写入：把密码藏进 R 通道最低位，返回 a 的 canvas（512×512） */
  function embed(ctx, password) {
    var plain = utf8Encode(password);
    if (plain.length > 100) throw new Error('密码太长（上限 100 字节，中文按 UTF-8 算）');

    // blob = "PWBK" + len + plain + checksum
    var blob = new Uint8Array(4 + 1 + plain.length + 1);
    blob[0] = 0x50; blob[1] = 0x57; blob[2] = 0x42; blob[3] = 0x4b; // PWBK
    blob[4] = plain.length;
    blob.set(plain, 5);
    var sum = 0;
    for (var i = 0; i < plain.length; i++) sum += plain[i];
    blob[5 + plain.length] = sum & 0xFF;

    var bits = [];
    for (var b = 0; b < blob.length; b++) {
      for (var k = 7; k >= 0; k--) bits.push((blob[b] >> k) & 1);
    }
    if (bits.length > POSITIONS.length) throw new Error('密码超出可容纳长度');

    var data = ctx.getImageData(0, 0, SIDE, SIDE);
    var d = data.data;
    for (var n = 0; n < bits.length; n++) {
      var idx = POSITIONS[n] * 4; // R 通道
      d[idx] = (d[idx] & 0xFE) | (bits[n] ^ (KEYSTREAM[n] & 1));
    }
    ctx.putImageData(data, 0, 0);
    return ctx.canvas;
  }

  /** 读取：从 R 通道最低位取回密码 */
  function read(ctx) {
    var data = ctx.getImageData(0, 0, SIDE, SIDE);
    var d = data.data;

    function take(count, offset) {
      var out = [];
      for (var i = offset; i < offset + count; i++) {
        out.push((d[POSITIONS[i] * 4] & 1) ^ (KEYSTREAM[i] & 1));
      }
      return out;
    }
    function toBytes(bits) {
      var out = new Uint8Array(Math.floor(bits.length / 8));
      for (var i = 0; i < out.length; i++) {
        var v = 0;
        for (var j = 0; j < 8; j++) v = (v << 1) | bits[i * 8 + j];
        out[i] = v;
      }
      return out;
    }

    var head = toBytes(take(40, 0));
    if (!(head[0] === 0x50 && head[1] === 0x57 && head[2] === 0x42 && head[3] === 0x4b)) {
      throw new Error('这不是密码本图片（a.png）');
    }
    var length = head[4];
    if (length > 100) throw new Error('密码长度异常');
    var body = toBytes(take((length + 1) * 8, 40));
    var password = utf8Decode(body.subarray(0, length));
    var chk = 0;
    var pwBytes = utf8Encode(password);
    for (var x = 0; x < pwBytes.length; x++) chk += pwBytes[x];
    if (body[length] !== (chk & 0xFF)) throw new Error('校验失败，图片可能被改动过');
    return password;
  }

  /**
   * 取图景中最暗 / 最亮 10% 的平均色，作为文字色和底色（简化版 b.png 用）
   * 对应 Python pick_colors
   */
  function pickColors(ctx) {
    var data = ctx.getImageData(0, 0, SIDE, SIDE).data;
    var items = [];
    for (var i = 0; i < data.length; i += 4) {
      var r = data[i], g = data[i + 1], b = data[i + 2];
      items.push([0.299 * r + 0.587 * g + 0.114 * b, r, g, b]);
    }
    items.sort(function (a, b) { return a[0] - b[0]; });
    var tenth = Math.floor(items.length / 10);
    function avg(range) {
      var r = 0, g = 0, b = 0;
      for (var i = 0; i < range.length; i++) {
        r += range[i][1]; g += range[i][2]; b += range[i][3];
      }
      var n = range.length || 1;
      return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    }
    return {
      dark: avg(items.slice(0, tenth)),
      light: avg(items.slice(items.length - tenth))
    };
  }

  /** 生成 b.png：浅底深字，把密码画上去，供当场核对（不含色块拼字效果） */
  function renderB(password, dark, light) {
    // 原图颜色过于单一时，取出来的暗色和亮色会几乎一样，字会变成背景色。
    // 对比度不够就强制用深字浅底，保证 b.png 一定能看清。
    function lum(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
    if (Math.abs(lum(light) - lum(dark)) < 45) {
      dark = [35, 35, 35];
      light = [250, 250, 250];
    }
    var cv = document.createElement('canvas');
    cv.width = SIDE; cv.height = SIDE;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgb(' + light.join(',') + ')';
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = 'rgb(' + dark.join(',') + ')';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var lines = [password.slice(0, 7), password.slice(7)];
    var size = 130;
    ctx.font = 'bold ' + size + 'px sans-serif';
    while (size > 20 && Math.max.apply(null, lines.map(function (l) {
      return ctx.measureText(l).width;
    })) > SIDE - 30) {
      size -= 2;
      ctx.font = 'bold ' + size + 'px sans-serif';
    }
    var lineH = size * 1.2;
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], SIDE / 2, SIDE / 2 + (i - 0.5) * lineH);
    }
    return cv;
  }

  function canvasToDataURL(canvas) { return canvas.toDataURL('image/png'); }

  global.PWCore = {
    loadImageFromFile: loadImageFromFile,
    toCanvas512: toCanvas512,
    embed: embed,
    read: read,
    pickColors: pickColors,
    renderB: renderB,
    canvasToDataURL: canvasToDataURL
  };
})(window);
