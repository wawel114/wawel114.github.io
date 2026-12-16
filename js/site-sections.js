/* ==================================================================
 * 栏目列表唯一数据源
 * ------------------------------------------------------------------
 * 电脑端栏目条（section-nav.js）和手机端胶囊（mobile-nav-capsules.js）
 * 都读 window.SITE_SECTIONS，不再各自写一份。
 * 以后加栏目、改名字、改链接，只改这里一次，两端自动同步。
 *
 * 每项：[显示名, 链接]。链接以 http 开头的按外链处理（新标签页打开、
 * 不算当前选中）。栏目页面由 scripts/section-pages.js 构建期生成。
 * 本脚本必须在两个导航脚本之前加载（见 _config.butterfly.yml 的 inject）。
 * ================================================================== */
window.SITE_SECTIONS = [
  ['软件', '/software/'],
  ['随笔', '/essays/'],
  ['阴暗角落', '/dark-corner/'],
  ['工具箱', '/toolbox/'],
  ['密码本', '/password-book/'],
  ['更新日志', '/changelog/'],
  ['Frutiger Aero Archive', 'https://frutigeraeroarchive.org/']
];
