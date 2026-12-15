/**
 * 简易带搜索下拉（原型）
 * SearchSelect.mount(el, { options:[{id,name}], value, placeholder, onChange })
 */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function mount(root, opts) {
    if (!root) return null;
    opts = opts || {};
    var options = opts.options || [];
    var value = opts.value || '';
    var placeholder = opts.placeholder || '请选择';
    var disabled = !!opts.disabled;
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : function () {};

    root.classList.add('ss-root');
    root.innerHTML =
      '<button type="button" class="ss-trigger"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="ss-label text-slate-400">' + esc(placeholder) + '</span>' +
      '<i class="fa-solid fa-chevron-down text-xs text-slate-400"></i></button>' +
      '<div class="ss-panel hidden">' +
      '<input type="text" class="ss-search" placeholder="输入关键字搜索" />' +
      '<div class="ss-list"></div></div>';

    var trigger = root.querySelector('.ss-trigger');
    var label = root.querySelector('.ss-label');
    var panel = root.querySelector('.ss-panel');
    var search = root.querySelector('.ss-search');
    var list = root.querySelector('.ss-list');
    var open = false;

    function selectedName() {
      var hit = options.find(function (o) { return String(o.id) === String(value); });
      return hit ? hit.name : '';
    }

    function paintLabel() {
      var name = selectedName();
      if (name) {
        label.textContent = name;
        label.classList.remove('text-slate-400');
        label.classList.add('text-slate-800');
      } else {
        label.textContent = placeholder;
        label.classList.add('text-slate-400');
        label.classList.remove('text-slate-800');
      }
    }

    function paintList(keyword) {
      var kw = String(keyword || '').trim().toLowerCase();
      var rows = options.filter(function (o) {
        if (!kw) return true;
        return String(o.name).toLowerCase().indexOf(kw) >= 0 || String(o.id).toLowerCase().indexOf(kw) >= 0;
      });
      if (!rows.length) {
        list.innerHTML = '<div class="ss-empty">无匹配项</div>';
        return;
      }
      list.innerHTML = rows.map(function (o) {
        var active = String(o.id) === String(value) ? ' is-active' : '';
        return '<button type="button" class="ss-item' + active + '" data-id="' + esc(o.id) + '">' + esc(o.name) + '</button>';
      }).join('');
      list.querySelectorAll('.ss-item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          value = btn.getAttribute('data-id');
          paintLabel();
          closePanel();
          onChange(value, selectedName());
        });
      });
    }

    function openPanel() {
      if (disabled) return;
      open = true;
      panel.classList.remove('hidden');
      search.value = '';
      paintList('');
      setTimeout(function () { search.focus(); }, 0);
    }

    function closePanel() {
      open = false;
      panel.classList.add('hidden');
    }

    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      if (open) closePanel();
      else openPanel();
    });
    search.addEventListener('input', function () { paintList(search.value); });
    search.addEventListener('click', function (e) { e.stopPropagation(); });

    document.addEventListener('click', function (e) {
      if (!root.contains(e.target)) closePanel();
    });

    paintLabel();

    return {
      getValue: function () { return value; },
      getName: selectedName,
      setValue: function (v) {
        value = v || '';
        paintLabel();
      },
      setOptions: function (next, keepValue) {
        options = next || [];
        if (!keepValue) value = '';
        else if (!options.some(function (o) { return String(o.id) === String(value); })) value = '';
        paintLabel();
        if (open) paintList(search.value);
      },
      setDisabled: function (flag) {
        disabled = !!flag;
        trigger.disabled = disabled;
        if (disabled) closePanel();
      }
    };
  }

  global.SearchSelect = { mount: mount };
})(window);
