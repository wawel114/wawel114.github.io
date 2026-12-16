/* ==================================================================
 * 手机端侧边栏胶囊导航（仅 ≤768px 生效，由 custom.css 控制显隐）
 *
 * 和电脑端横幅下方的栏目条保持一致，只放那些固定栏目，
 * 不再逐个罗列分类、标签、归档、最新文章。原因：标签一多，
 * 胶囊条会变成几十个，滑半天也滑不到头，反而不好用。
 * 想看全部分类/标签/归档，手机浏览器可直接进 /categories/、
 * /tags/、/archives/ 三个聚合页。
 *
 * 栏目列表来自 site-sections.js（两端的唯一数据源），
 * 下面的兜底只在数据源没加载出来时生效，正常不会用到。
 * 改栏目只改 site-sections.js，两端自动同步。
 * ================================================================== */
(function () {
  'use strict';

  var items = window.SITE_SECTIONS || [
    ['软件', '/software/'],
    ['随笔', '/essays/'],
    ['阴暗角落', '/dark-corner/'],
    ['工具箱', '/toolbox/'],
    ['密码本', '/password-book/'],
    ['更新日志', '/changelog/'],
    ['Frutiger Aero Archive', 'https://frutigeraeroarchive.org/']
  ];

  function buildCapsules() {
    var aside = document.getElementById('aside-content');
    if (!aside) return; // 某些页面（如 404）没有侧边栏
    if (aside.querySelector('.mnav-capsules')) return; // 已生成，避免重复

    var pills = items.map(function (it) {
      var label = it[0], href = it[1];
      if (!label || !href) return '';
      var external = /^https?:\/\//.test(href);
      return '<a class="mnav-pill" href="' + href + '"' +
        (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
        '<span>' + label + '</span></a>';
    }).join('');

    if (!pills) return;

    var wrap = document.createElement('div');
    wrap.className = 'mnav-capsules';
    wrap.innerHTML = '<div class="mnav-pills">' + pills + '</div>';

    // 插到个人信息卡片（头像/公告）之后、sticky_layout 之前
    var anchor = aside.querySelector('.card-announcement') || aside.querySelector('.card-info');
    if (anchor && anchor.nextSibling) {
      aside.insertBefore(wrap, anchor.nextSibling);
    } else {
      aside.appendChild(wrap);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildCapsules);
  } else {
    buildCapsules();
  }
})();
