/**
 * v1.2.0 周期效率汇总推送配置（原型）
 * 日 / 周 / 月 各自启用开关、人员（组织选人）、企微群（名称+群地址添加）
 */
(function (global) {
  var KEY = 'tosPeriodPushConfig_v120';

  var EMPTY_TARGET = { people: [], groups: [] };

  function normalizeGroup(g, idx) {
    if (!g) return null;
    var name = String(g.name || '').trim();
    if (!name) return null;
    return {
      id: g.id || ('g_' + Date.now().toString(36) + '_' + (idx || 0)),
      name: name,
      url: String(g.url || g.address || '').trim()
    };
  }

  var DEFAULT = {
    daily: {
      enabled: true,
      cronLabel: '每日 08:30',
      scopeLabel: '上个昼夜工班（开班日=昨天 · 白班+夜班）',
      people: [
        { id: 'u001', name: '张调度', dept: '调度中心' },
        { id: 'u002', name: '李班长', dept: '装卸一班' }
      ],
      groups: [
        { id: 'g001', name: '装卸现场群', url: 'https://work.weixin.qq.com/group/demo-xiezai' }
      ]
    },
    weekly: {
      enabled: true,
      cronLabel: '每周一 08:30',
      scopeLabel: '上周自然周（开班日 周一～周日）',
      people: [
        { id: 'u001', name: '张调度', dept: '调度中心' },
        { id: 'u003', name: '王值班', dept: '调度中心' }
      ],
      groups: [
        { id: 'g002', name: '调度值班群', url: 'https://work.weixin.qq.com/group/demo-diaodu' }
      ]
    },
    monthly: {
      enabled: false,
      cronLabel: '每月 1 日 08:30',
      scopeLabel: '上月自然月（开班日）',
      people: [{ id: 'u001', name: '张调度', dept: '调度中心' }],
      groups: [
        { id: 'g002', name: '调度值班群', url: 'https://work.weixin.qq.com/group/demo-diaodu' }
      ]
    }
  };

  var DEMO_ROWS = {
    all: [
      { driver: '某司机G', qty: 1284.0, hours: 10.5, avg: 122.29, effHours: 9.0, effAvg: 142.67 },
      { driver: '某司机M', qty: 1106.5, hours: 10.0, avg: 110.65, effHours: 8.5, effAvg: 130.18 },
      { driver: '某司机N', qty: 986.0, hours: 9.5, avg: 103.79, effHours: 8.0, effAvg: 123.25 }
    ],
    bag: [
      { driver: '某司机G', qty: 620.0, hours: 5.0, avg: 124.0, effHours: 4.5, effAvg: 137.78 },
      { driver: '某司机O', qty: 512.0, hours: 4.5, avg: 113.78, effHours: 4.0, effAvg: 128.0 }
    ],
    bulk: [
      { driver: '某司机M', qty: 880.0, hours: 6.0, avg: 146.67, effHours: 5.5, effAvg: 160.0 },
      { driver: '某司机N', qty: 640.0, hours: 5.0, avg: 128.0, effHours: 4.5, effAvg: 142.22 }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeChannel(ch, key) {
    ch = ch || {};
    var base = DEFAULT[key] || {};
    var groupsSrc = Array.isArray(ch.groups) ? ch.groups : clone(base.groups || []);
    return {
      enabled: typeof ch.enabled === 'boolean' ? ch.enabled : !!base.enabled,
      cronLabel: ch.cronLabel || base.cronLabel || '',
      scopeLabel: ch.scopeLabel || base.scopeLabel || '',
      people: Array.isArray(ch.people) ? ch.people : clone(base.people || []),
      groups: groupsSrc.map(normalizeGroup).filter(Boolean)
    };
  }

  function normalize(cfg) {
    return {
      daily: normalizeChannel(cfg && cfg.daily, 'daily'),
      weekly: normalizeChannel(cfg && cfg.weekly, 'weekly'),
      monthly: normalizeChannel(cfg && cfg.monthly, 'monthly')
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) {}
    return normalize(clone(DEFAULT));
  }

  function save(cfg) {
    try {
      localStorage.setItem(KEY, JSON.stringify(normalize(cfg)));
    } catch (e) {}
  }

  function fmtNum(n, digits) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toFixed(digits == null ? 2 : digits);
  }

  function rowsBlock(title, rows) {
    var lines = ['【' + title + '】'];
    if (!rows || !rows.length) {
      lines.push('暂无数据');
      return lines.join('\n');
    }
    lines.push('司机｜总作业量(吨)｜总作业时长(h)｜总平均｜有效时长(h)｜有效平均');
    rows.forEach(function (r) {
      lines.push(
        r.driver + '｜' +
        fmtNum(r.qty) + '｜' +
        fmtNum(r.hours) + '｜' +
        fmtNum(r.avg) + '｜' +
        fmtNum(r.effHours) + '｜' +
        fmtNum(r.effAvg)
      );
    });
    return lines.join('\n');
  }

  function typeTitle(type) {
    if (type === 'daily') return '日推送 · 上个昼夜工班完整作业量';
    if (type === 'weekly') return '周推送 · 上周完整作业量';
    if (type === 'monthly') return '月推送 · 上月完整作业量';
    return '周期推送';
  }

  function periodHint(type) {
    if (type === 'daily') return '统计区间：开班日=昨天（白班+夜班）· 数据口径：全部状态';
    if (type === 'weekly') return '统计区间：上周自然周（开班日）· 数据口径：全部状态';
    if (type === 'monthly') return '统计区间：上月自然月（开班日）· 数据口径：全部状态';
    return '';
  }

  function formatPeriodMessage(type, demo) {
    demo = demo || DEMO_ROWS;
    return [
      typeTitle(type),
      periodHint(type),
      '推送时刻：08:30',
      '',
      rowsBlock('全部货种', demo.all),
      '',
      rowsBlock('吨包袋', demo.bag),
      '',
      rowsBlock('散货', demo.bulk)
    ].join('\n');
  }

  function formatGroupLabel(g) {
    if (!g) return '';
    return g.name + (g.url ? '（' + g.url + '）' : '');
  }

  function showPushModal(type, cfg) {
    var ch = (cfg && cfg[type]) || EMPTY_TARGET;
    if (!ch.enabled) {
      alert('该推送类型未启用，请先打开开关并保存。');
      return false;
    }
    if (!(ch.people || []).length && !(ch.groups || []).length) {
      alert('请至少配置推送人员或企微群后再模拟推送。');
      return false;
    }
    var text = formatPeriodMessage(type);
    var people = (ch.people || []).map(function (p) { return p.name; }).join('、') || '（未选人员）';
    var groups = (ch.groups || []).map(formatGroupLabel).join('、') || '（未添加群）';

    var mask = document.createElement('div');
    mask.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:90;display:flex;align-items:center;justify-content:center;padding:24px;';
    mask.innerHTML =
      '<div style="width:100%;max-width:520px;max-height:90vh;overflow:auto;background:#fff;border-radius:20px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.15);">' +
        '<div style="font-weight:600;font-size:15px;margin-bottom:8px;">模拟推送 · ' + typeTitle(type) + '</div>' +
        '<div style="font-size:12px;color:#64748b;margin-bottom:12px;">已推送至人员：' + people + '<br/>已推送至群：' + groups + '</div>' +
        '<pre style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;font-size:12px;line-height:1.7;white-space:pre-wrap;color:#0f172a;margin:0 0 14px;">' +
          text.replace(/</g, '&lt;') +
        '</pre>' +
        '<button type="button" id="periodPushOk" style="width:100%;border:0;border-radius:16px;background:#0f766e;color:#fff;padding:10px;font-size:14px;cursor:pointer;">知道了</button>' +
      '</div>';
    document.body.appendChild(mask);
    mask.querySelector('#periodPushOk').onclick = function () { mask.remove(); };
    mask.onclick = function (e) { if (e.target === mask) mask.remove(); };
    return true;
  }

  global.PeriodPushConfig = {
    KEY: KEY,
    DEFAULT: DEFAULT,
    DEMO_ROWS: DEMO_ROWS,
    ORG_PEOPLE: [
      { dept: '调度中心', list: [
        { id: 'u001', name: '张调度', dept: '调度中心' },
        { id: 'u003', name: '王值班', dept: '调度中心' }
      ]},
      { dept: '装卸一班', list: [
        { id: 'u002', name: '李班长', dept: '装卸一班' },
        { id: 'u004', name: '赵组长', dept: '装卸一班' }
      ]},
      { dept: '装卸二班', list: [
        { id: 'u005', name: '钱班长', dept: '装卸二班' }
      ]}
    ],
    load: load,
    save: save,
    normalizeGroup: normalizeGroup,
    formatPeriodMessage: formatPeriodMessage,
    formatGroupLabel: formatGroupLabel,
    showPushModal: showPushModal,
    typeTitle: typeTitle
  };
})(window);
