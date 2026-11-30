/**
 * v1.2.0 列表全屏：卡片内「全屏」按钮 → 铺满可视区；Esc / 退出全屏关闭。
 * 用法：给列表卡片加 class="list-fs-card"，表体滚动容器加 class="list-fs-body"，
 * 标题栏放按钮：onclick="ListFullscreen.toggle(this)"
 */
(function (global) {
  var STYLE_ID = 'tos-list-fullscreen-style';
  var activeCard = null;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = document.createElement('style');
    css.id = STYLE_ID;
    css.textContent = [
      '.list-fs-card { position: relative; }',
      /* 默认：列表区域尽量占满剩余视口，便于多行展示 */
      '.list-fs-body { max-height: min(70vh, calc(100vh - 280px)); overflow: auto; }',
      '.list-fs-card.list-fs-open {',
      '  position: fixed !important; inset: 12px !important; z-index: 90 !important;',
      '  width: auto !important; max-width: none !important; margin: 0 !important;',
      '  border-radius: 24px !important; box-shadow: 0 12px 40px rgba(0,0,0,0.18) !important;',
      '  display: flex !important; flex-direction: column !important; background: #fff !important;',
      '}',
      '.list-fs-card.list-fs-open .list-fs-body {',
      '  flex: 1 1 auto; max-height: none !important; min-height: 0; overflow: auto;',
      '}',
      '.list-fs-card.list-fs-open thead th { position: sticky; top: 0; z-index: 2; }',
      '.list-fs-mask {',
      '  position: fixed; inset: 0; background: rgba(15,23,42,0.45); z-index: 85; display: none;',
      '}',
      '.list-fs-mask.open { display: block; }',
      '.list-fs-btn {',
      '  border-radius: 20px; border: 1px solid #e2e8f0; background: #fff; color: #334155;',
      '  padding: 6px 12px; font-size: 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;',
      '  transition: all .15s ease;',
      '}',
      '.list-fs-btn:hover { border-color: #0f766e; color: #0f766e; }',
      '.list-fs-btn:active { transform: scale(0.95); }'
    ].join('\n');
    document.head.appendChild(css);
  }

  function ensureMask() {
    var mask = document.getElementById('listFsMask');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'listFsMask';
      mask.className = 'list-fs-mask';
      mask.addEventListener('click', close);
      document.body.appendChild(mask);
    }
    return mask;
  }

  function findCard(el) {
    if (!el) return null;
    return el.closest ? el.closest('.list-fs-card') : null;
  }

  function setBtnState(card, open) {
    if (!card) return;
    var btn = card.querySelector('.list-fs-btn');
    if (!btn) return;
    btn.innerHTML = open
      ? '<i class="fa-solid fa-compress"></i>退出全屏'
      : '<i class="fa-solid fa-expand"></i>全屏';
    btn.title = open ? '退出全屏' : '列表全屏展示';
  }

  function close() {
    var mask = document.getElementById('listFsMask');
    if (mask) mask.classList.remove('open');
    if (activeCard) {
      activeCard.classList.remove('list-fs-open');
      setBtnState(activeCard, false);
      activeCard = null;
    }
    document.body.style.overflow = '';
  }

  function open(card) {
    if (!card) return;
    ensureStyle();
    ensureMask().classList.add('open');
    if (activeCard && activeCard !== card) {
      activeCard.classList.remove('list-fs-open');
      setBtnState(activeCard, false);
    }
    activeCard = card;
    card.classList.add('list-fs-open');
    setBtnState(card, true);
    document.body.style.overflow = 'hidden';
  }

  function toggle(fromEl) {
    ensureStyle();
    var card = findCard(fromEl);
    if (!card) return;
    if (card.classList.contains('list-fs-open')) close();
    else open(card);
  }

  function onKey(e) {
    if (e.key === 'Escape' && activeCard) close();
  }

  function mount() {
    ensureStyle();
    ensureMask();
    document.addEventListener('keydown', onKey);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  global.ListFullscreen = { toggle: toggle, open: open, close: close };
})(window);
