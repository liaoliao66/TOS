/**
 * v1.3.0 效率智能机器人
 * 继承 v1.2.0 三册；新增「作业对比」册（交接单 vs 司机总量）与交接单口径问句。
 * 枚举匹配 → 参数抽取 → 叠加页面筛选作答；未命中拒答。
 */
(function (global) {
  var STORAGE_KEY = 'tos_eff_agent_shortcuts_v13';
  var DEMO_DRIVERS = ['某司机A', '某司机B', '某司机C', '某司机D', '某司机E', '某司机F', '某司机G', '某司机H'];
  var DEMO_SHIPS = ['长航货001', '江海联运02', '武港散货03', '某某轮', '远航货轮', '江海货005'];
  var DEMO_BERTHS = ['1#泊位', '2#泊位', '3#泊位', '4#泊位', '5#泊位', '6#泊位'];
  var DEMO_CARGO_L1 = ['集装箱', '散货', '件杂货'];
  var DEMO_CARGO_L2 = ['煤炭', '氧化钙', '矿石', '粮食', '钢材', '木材', '化肥'];
  var DEMO_CARGO_L1_MAP = {
    '集装箱': ['集装箱'],
    '散货': ['煤炭', '氧化钙', '矿石', '粮食', '化肥'],
    '件杂货': ['钢材', '木材', '件杂货']
  };
  var DEMO_MACHINES = ['1#门机', '2#门机', '3#门机', '1#装船机', '2#装船机', '1#卸船机', '2#卸船机'];
  var DEMO_MACHINE_TYPES = ['门机', '装船机', '卸船机'];

  var PAGE_PRESETS = {
    master: [
      { label: '5号泊位作业量', q: '5号泊位作业量多少', typeId: 'DRV_TIME_BERTH_QTY' },
      { label: '各泊位产量对比', q: '各泊位产量对比', typeId: 'DRV_BERTH_COMPARE' },
      { label: '泊位作业量排名', q: '泊位作业量排名', typeId: 'DRV_BERTH_TOPN' },
      { label: '船舶作业量 Top5', q: '当前筛选下船舶作业量 Top5', typeId: 'DRV_SHIP_TOPN_QTY' },
      { label: '指定船舶作业量', q: '本周长航货001作业量多少', typeId: 'DRV_TIME_SHIP_QTY' },
      { label: '一级货种（散货）', q: '本周散货一共多少吨', typeId: 'DRV_TIME_CARGO_L1_QTY' },
      { label: '二级货种结构', q: '散货下各二级货种产量占比', typeId: 'DRV_CARGO_L1_L2_STRUCT' },
      { label: '机械产量排名', q: '机械产量排名', typeId: 'DRV_MACHINE_TOPN' },
      { label: '门机合计产量', q: '本周门机合计产量', typeId: 'DRV_TIME_MACHINE_TYPE_QTY' },
      { label: '泊位×机械产量', q: '5号泊位 1#门机产量', typeId: 'DRV_TIME_BERTH_MACHINE_QTY' },
      { label: '时间×泊位×货种', q: '本周 2#泊位 煤炭作业量多少', typeId: 'DRV_TIME_BERTH_CARGO_QTY' },
      { label: '司机效率 Top5', q: '按当前筛选给出司机效率 Top5', typeId: 'DRV_TOPN_EFF' }
    ],
    volume: [
      { label: '5号泊位作业量', q: '5号泊位作业量多少', typeId: 'VOL_TIME_BERTH_QTY' },
      { label: '5号泊位占比', q: '5号泊位作业量占比', typeId: 'VOL_BERTH_RATIO' },
      { label: '各泊位产量对比', q: '各泊位产量对比', typeId: 'VOL_BERTH_COMPARE' },
      { label: '船舶作业量 Top5', q: '船舶作业量 Top5', typeId: 'VOL_SHIP_TOPN_QTY' },
      { label: '指定船舶作业量', q: '本周长航货001作业量', typeId: 'VOL_TIME_SHIP_QTY' },
      { label: '一级货种（散货）', q: '本周散货一共多少吨', typeId: 'VOL_TIME_CARGO_L1_QTY' },
      { label: '二级货种结构', q: '散货下各二级货种产量占比', typeId: 'VOL_CARGO_L1_L2_STRUCT' },
      { label: '机械产量排名', q: '机械产量排名', typeId: 'VOL_MACHINE_TOPN' },
      { label: '门机合计产量', q: '本周门机合计产量', typeId: 'VOL_TIME_MACHINE_TYPE_QTY' },
      { label: '泊位×机械产量', q: '5号泊位 1#门机产量', typeId: 'VOL_TIME_BERTH_MACHINE_QTY' },
      { label: '区间总作业量', q: '按当前筛选给出区间总作业量', typeId: 'VOL_TOTAL_QTY' },
      { label: '时间×泊位×货种', q: '本周 2#泊位煤炭作业量', typeId: 'VOL_TIME_BERTH_CARGO_QTY' }
    ],
    ship: [
      { label: '5号泊位占比', q: '5号泊位作业量占比', typeId: 'SHIP_BERTH_RATIO' },
      { label: '各泊位产量对比', q: '各泊位产量对比', typeId: 'SHIP_BERTH_COMPARE' },
      { label: '船舶产量 Top5', q: '船舶产量 Top5', typeId: 'SHIP_SHIP_TOPN_QTY' },
      { label: '指定船舶产量', q: '本周长航货001产量多少', typeId: 'SHIP_TIME_SHIP_QTY' },
      { label: '一级货种（散货）', q: '本周散货船产量', typeId: 'SHIP_TIME_CARGO_L1_QTY' },
      { label: '二级货种结构', q: '散货下各二级货种产量占比', typeId: 'SHIP_CARGO_L1_L2_STRUCT' },
      { label: '机械产量排名', q: '机械产量排名', typeId: 'SHIP_MACHINE_TOPN' },
      { label: '门机合计产量', q: '本周门机合计产量', typeId: 'SHIP_TIME_MACHINE_TYPE_QTY' },
      { label: '泊位×机械产量', q: '5号泊位门机产量', typeId: 'SHIP_TIME_BERTH_MACHINE_QTY' },
      { label: '单船效率 Top5', q: '按当前筛选给出单船效率 Top5', typeId: 'SHIP_TOPN_EFF' },
      { label: '时间×货种效率', q: '本周煤炭船平均效率', typeId: 'SHIP_TIME_CARGO_EFF' },
      { label: '时间×船×货种', q: '长航货001本周煤炭效率', typeId: 'SHIP_TIME_SHIP_CARGO' }
    ],
    compare: [
      { label: '指定船偏差', q: '长航货001交接单和司机差多少吨', typeId: 'CMP_SHIP_DIFF' },
      { label: '偏差最大 Top5', q: '哪些船偏差最大 Top5', typeId: 'CMP_DIFF_TOPN' },
      { label: '司机填少了', q: '哪些船司机填少了', typeId: 'CMP_DRIVER_SHORT' },
      { label: '有交接单无司机', q: '有交接单但司机没录入的船', typeId: 'CMP_HANDOVER_ONLY' },
      { label: '交接单区间总量', q: '交接单口径这几天一共多少吨', typeId: 'HO_TIME_TOTAL' },
      { label: '交接单指定船', q: '交接单口径本周长航货001多少吨', typeId: 'HO_TIME_SHIP_QTY' }
    ]
  };

  function T(pages, name, patterns, extra) {
    var o = { pages: pages, name: name, patterns: patterns || [], specificity: 0 };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }

  var TYPE_DEFS = {
    /* 司机效率 · 基础 */
    DRV_TOTAL_QTY: T(['master'], '指定司机 · 作业总量', [/作业总量/, /干了多少/, /总吨/], { needDriver: true, specificity: 1 }),
    DRV_EFF_VALUE: T(['master'], '指定司机 · 效率值', [/效率多少/, /单人效率/], { needDriver: true, specificity: 1 }),
    DRV_TOPN_EFF: T(['master'], '司机效率 TopN', [/效率\s*Top/, /效率排名/, /谁效率高/]),
    DRV_TOPN_QTY: T(['master'], '司机作业量 TopN', [/作业量\s*Top/, /产量前/, /谁作业量高/]),
    DRV_SHIFT_COMPARE: T(['master'], '白班 vs 夜班对比', [/白班.*夜班/, /班次对比/], { specificity: 1 }),
    DRV_TREND_READ: T(['master'], '解读趋势图', [/解读.*趋势/, /趋势图/]),
    DRV_ABNORMAL_QTY: T(['master'], '异常产量偏高司机', [/异常产量/, /异常.*偏高/]),
    DRV_BERTH_SLICE: T(['master'], '某泊位下司机表现', [/泊位.*司机/], { specificity: 1 }),
    DRV_CARGO_SLICE: T(['master'], '某货种下司机表现', [/货种.*司机/, /谁干得多/], { specificity: 1 }),
    DRV_TIME_BERTH_CARGO_DRIVER_QTY: T(['master'], '时间×泊位×货种×司机', [/在.*泊位.*干了/], { needDriver: true, needBerth: true, needCargo: true, specificity: 4 }),
    DRV_TIME_BERTH_CARGO_QTY: T(['master'], '时间×泊位×货种 → 作业量', [/泊位.*煤炭|煤炭.*泊位/], { needBerth: true, needCargo: true, specificity: 3 }),
    DRV_TIME_BERTH_QTY: T(['master'], '时间×泊位 → 作业量', [/泊位.*作业量/, /号泊位作业量/, /#泊位作业量/], { needBerth: true, specificity: 2 }),
    DRV_TIME_CARGO_QTY: T(['master'], '时间×货种 → 作业量', [/氧化钙.*吨/, /煤炭.*吨/], { needCargo: true, specificity: 2 }),
    DRV_BERTH_SHIFT_COMPARE: T(['master'], '泊位白夜班对比', [/泊位.*白班.*夜班/], { needBerth: true, specificity: 3 }),
    DRV_TIME_MACHINE_QTY: T(['master'], '时间×机械 → 作业量', [/门机.*作业量/, /装船机.*作业量/], { needMachine: true, specificity: 2 }),
    /* 司机效率 · 船舶/泊位/货种/机械统计 */
    DRV_TIME_SHIP_QTY: T(['master'], '时间×船舶 → 作业量', [/轮.*作业量/, /船舶.*作业量/], { needShip: true, specificity: 2 }),
    DRV_TIME_SHIP_CARGO_QTY: T(['master'], '时间×船舶×货种', [/轮.*煤炭|煤炭.*轮/], { needShip: true, needCargo: true, specificity: 3 }),
    DRV_SHIP_TOPN_QTY: T(['master'], '船舶作业量 TopN', [/船舶作业量\s*Top/, /船舶产量/, /船.*作业量排名/], { specificity: 1 }),
    DRV_SHIP_TOPN_EFF: T(['master'], '船舶效率 TopN', [/船舶效率排名/, /船.*效率\s*Top/], { specificity: 1 }),
    DRV_BERTH_COMPARE: T(['master'], '各泊位产量对比', [/各泊位/, /泊位.*对比/, /泊位产量对比/], { specificity: 1 }),
    DRV_BERTH_RATIO: T(['master'], '指定泊位产量占比', [/泊位.*占比/, /占比多少/], { needBerth: true, specificity: 2 }),
    DRV_BERTH_TOPN: T(['master'], '泊位作业量排行', [/泊位作业量排名/, /泊位.*排名/, /泊位Top/], { specificity: 1 }),
    DRV_TIME_CARGO_L1_QTY: T(['master'], '时间×一级货种', [/散货一共/, /集装箱一共/, /件杂货一共/, /一级货种/], { needCargoL1: true, specificity: 2 }),
    DRV_TIME_CARGO_L2_QTY: T(['master'], '时间×二级货种', [/二级货种/], { needCargo: true, specificity: 2 }),
    DRV_CARGO_L1_L2_STRUCT: T(['master'], '一级下二级货种结构', [/二级货种产量占比/, /下各二级/, /货种结构占比/], { needCargoL1: true, specificity: 2 }),
    DRV_MACHINE_TOPN: T(['master'], '机械产量 TopN', [/机械产量排名/, /门机作业量排名/, /机械.*Top/], { specificity: 1 }),
    DRV_TIME_MACHINE_TYPE_QTY: T(['master'], '时间×机械类型合计', [/门机合计/, /装船机合计/, /卸船机合计/, /门机.*产量/], { needMachineType: true, specificity: 2 }),
    DRV_TIME_BERTH_MACHINE_QTY: T(['master'], '时间×泊位×机械', [/泊位.*门机/, /泊位.*装船机/, /号泊位.*产量/], { needBerth: true, specificity: 3 }),

    /* 作业统计 */
    VOL_TOTAL_QTY: T(['volume'], '区间总作业量', [/总作业量/, /按当前筛选给出区间/]),
    VOL_SHIFT_COMPARE: T(['volume'], '白班夜班产量对比', [/白班.*夜班.*产量/, /班次产量/], { specificity: 1 }),
    VOL_CARGO_STRUCT: T(['volume'], '货种结构解读', [/货种结构/, /结构图/]),
    VOL_TREND_READ: T(['volume'], '趋势拐点说明', [/拐点/, /解读作业量趋势/]),
    VOL_PERIOD_COMPARE: T(['volume'], '周期对比', [/本周.*上周/, /环比/], { specificity: 1 }),
    VOL_DAY_DETAIL: T(['volume'], '某日产量', [/今天总产量/, /当日产量/], { specificity: 1 }),
    VOL_TIME_CARGO_QTY: T(['volume'], '时间×货种', [/煤炭一共/], { needCargo: true, specificity: 2 }),
    VOL_TIME_SHIFT_CARGO_QTY: T(['volume'], '时间×班次×货种', [/白班.*氧化钙/], { needCargo: true, specificity: 3 }),
    VOL_TIME_BERTH_QTY: T(['volume'], '时间×泊位', [/泊位.*作业量/, /号泊位作业量/], { needBerth: true, specificity: 2 }),
    VOL_TIME_BERTH_CARGO_QTY: T(['volume'], '时间×泊位×货种', [/泊位.*煤炭/], { needBerth: true, needCargo: true, specificity: 3 }),
    VOL_DAY_CARGO_QTY: T(['volume'], '某日×货种', [/今天.*煤炭/], { needCargo: true, specificity: 2 }),
    VOL_TIME_CARGO_SHIFT_COMPARE: T(['volume'], '货种×班次对比', [/煤炭.*白班.*夜班/], { needCargo: true, specificity: 3 }),
    VOL_TIME_SHIP_QTY: T(['volume'], '时间×船舶', [/轮.*作业量/], { needShip: true, specificity: 2 }),
    VOL_TIME_SHIP_CARGO_QTY: T(['volume'], '时间×船舶×货种', [/轮.*煤炭/], { needShip: true, needCargo: true, specificity: 3 }),
    VOL_SHIP_TOPN_QTY: T(['volume'], '船舶作业量 TopN', [/船舶作业量\s*Top/, /船舶产量 Top/], { specificity: 1 }),
    VOL_BERTH_COMPARE: T(['volume'], '各泊位产量对比', [/各泊位/, /泊位产量对比/], { specificity: 1 }),
    VOL_BERTH_RATIO: T(['volume'], '指定泊位占比', [/泊位.*占比/], { needBerth: true, specificity: 2 }),
    VOL_BERTH_TOPN: T(['volume'], '泊位作业量排行', [/泊位作业量排名/, /泊位.*排名/], { specificity: 1 }),
    VOL_TIME_CARGO_L1_QTY: T(['volume'], '时间×一级货种', [/散货一共/, /集装箱一共/], { needCargoL1: true, specificity: 2 }),
    VOL_TIME_CARGO_L2_QTY: T(['volume'], '时间×二级货种', [/氧化钙一共/], { needCargo: true, specificity: 2 }),
    VOL_CARGO_L1_L2_STRUCT: T(['volume'], '一级下二级结构', [/二级货种产量占比/, /下各二级/], { needCargoL1: true, specificity: 2 }),
    VOL_TIME_MACHINE_QTY: T(['volume'], '时间×机械', [/门机.*作业量/], { needMachine: true, specificity: 2 }),
    VOL_MACHINE_TOPN: T(['volume'], '机械产量 TopN', [/机械产量排名/, /机械.*Top/], { specificity: 1 }),
    VOL_TIME_MACHINE_TYPE_QTY: T(['volume'], '时间×机械类型', [/门机合计/, /门机.*产量/], { needMachineType: true, specificity: 2 }),
    VOL_TIME_BERTH_MACHINE_QTY: T(['volume'], '时间×泊位×机械', [/泊位.*门机/], { needBerth: true, specificity: 3 }),

    /* 船舶效率 */
    SHIP_TOPN_EFF: T(['ship'], '单船效率 TopN', [/单船效率\s*Top/, /船舶效率\s*Top/]),
    SHIP_LONG_PORT: T(['ship'], '在港用时偏长船', [/在港.*(偏长|长)/]),
    SHIP_RANK_READ: T(['ship'], '解读船舶效率排名', [/解读.*排名/, /排名图/]),
    SHIP_SHORE_RATIO: T(['ship'], '岸电作业占比', [/岸电.*占比/], { specificity: 1 }),
    SHIP_ONE_EFF: T(['ship'], '指定船效率', [/轮.*效率/], { needShip: true, specificity: 1 }),
    SHIP_CARGO_SLICE: T(['ship'], '某货种船舶效率', [/件杂货.*船/, /散货船效率/], { needCargo: true, specificity: 1 }),
    SHIP_TIME_CARGO_EFF: T(['ship'], '时间×货种效率/产量', [/船平均效率/, /煤炭船/], { needCargo: true, specificity: 2 }),
    SHIP_TIME_SHIP_CARGO: T(['ship'], '时间×船×货种', [/煤炭效率/], { needShip: true, needCargo: true, specificity: 3 }),
    SHIP_TIME_CARGO_TOPN: T(['ship'], '时间×货种 TopN', [/煤炭.*Top/], { needCargo: true, specificity: 2 }),
    SHIP_TIME_CARGO_LONG_PORT: T(['ship'], '时间×货种在港偏长', [/散货.*在港/], { needCargo: true, specificity: 2 }),
    SHIP_TIME_SHORE_CARGO: T(['ship'], '时间×岸电×货种', [/煤炭岸电/], { needCargo: true, specificity: 2 }),
    SHIP_TIME_SHIP_QTY: T(['ship'], '时间×船舶产量', [/轮.*产量/, /产量多少/], { needShip: true, specificity: 2 }),
    SHIP_SHIP_TOPN_QTY: T(['ship'], '船舶产量 TopN', [/船舶产量\s*Top/, /船.*产量排名/], { specificity: 1 }),
    SHIP_BERTH_COMPARE: T(['ship'], '各泊位产量对比', [/各泊位/, /泊位产量对比/], { specificity: 1 }),
    SHIP_BERTH_RATIO: T(['ship'], '指定泊位占比', [/泊位.*占比/], { needBerth: true, specificity: 2 }),
    SHIP_BERTH_TOPN: T(['ship'], '泊位产量排行', [/泊位作业量排名/, /泊位.*排名/], { specificity: 1 }),
    SHIP_TIME_CARGO_L1_QTY: T(['ship'], '时间×一级货种', [/散货船产量/, /散货一共/], { needCargoL1: true, specificity: 2 }),
    SHIP_TIME_CARGO_L2_QTY: T(['ship'], '时间×二级货种', [/氧化钙船产量/], { needCargo: true, specificity: 2 }),
    SHIP_CARGO_L1_L2_STRUCT: T(['ship'], '一级下二级结构', [/二级货种产量占比/, /下各二级/], { needCargoL1: true, specificity: 2 }),
    SHIP_TIME_MACHINE_QTY: T(['ship'], '时间×机械关联产量', [/门机.*产量/, /关联.*产量/], { needMachine: true, specificity: 2 }),
    SHIP_MACHINE_TOPN: T(['ship'], '机械产量 TopN', [/机械产量排名/, /机械.*Top/], { specificity: 1 }),
    SHIP_TIME_MACHINE_TYPE_QTY: T(['ship'], '时间×机械类型', [/门机合计/, /门机.*产量/], { needMachineType: true, specificity: 2 }),
    SHIP_TIME_BERTH_MACHINE_QTY: T(['ship'], '时间×泊位×机械', [/泊位.*门机/, /号泊位门机/], { needBerth: true, specificity: 3 }),
    /* v1.3.0 · 作业对比 / 交接单口径 */
    CMP_TRIPLE_DIFF: T(['compare'], '客户×合同×船偏差', [/客户.*合同.*差/, /合同.*船.*差/], { needShip: true, specificity: 4 }),
    CMP_SHIP_DIFF: T(['compare'], '指定船总量偏差', [/交接单.*司机.*差/, /司机.*交接单.*差/, /差多少吨/, /对不上/], { needShip: true, specificity: 3 }),
    CMP_DIFF_TOPN: T(['compare'], '偏差绝对值 TopN', [/偏差.*Top/, /偏差最大/, /哪些船偏差/], { specificity: 2 }),
    CMP_DRIVER_SHORT: T(['compare'], '司机偏少清单', [/填少了/, /司机偏少/, /少录/], { specificity: 2 }),
    CMP_DRIVER_OVER: T(['compare'], '司机偏多清单', [/填多了/, /司机偏多/, /多录/], { specificity: 2 }),
    CMP_RATE_ALERT: T(['compare'], '偏差率超阈值', [/偏差超过/, /偏差率/], { specificity: 2 }),
    CMP_HANDOVER_ONLY: T(['compare'], '有交接单无司机', [/有交接单.*没录入/, /有交接单无司机/], { specificity: 2 }),
    CMP_DRIVER_ONLY: T(['compare'], '有司机无交接单', [/有司机.*没有交接单/, /无交接单/], { specificity: 2 }),
    HO_TIME_SHIP_QTY: T(['compare', 'volume', 'ship'], '交接单·时间×船', [/交接单口径.*吨/, /交接单.*作业量/], { needShip: true, specificity: 3 }),
    HO_TIME_TOTAL: T(['compare', 'volume'], '交接单·区间总量', [/交接单口径.*一共/, /交接单.*总量/], { specificity: 2 }),
    HO_TIME_CUST_QTY: T(['compare', 'volume'], '交接单·时间×客户', [/交接单.*客户/, /武钢.*交接单/], { specificity: 2 }),
    HO_TIME_CONTRACT_QTY: T(['compare', 'volume'], '交接单·时间×合同', [/交接单.*合同/, /合同.*交接单/], { specificity: 2 }),
    HO_CODE_QTY: T(['compare'], '指定交接单作业量', [/JJD\d+/, /交接单号/], { specificity: 2 }),
    HO_LOAD_STRUCT: T(['compare', 'ship'], '交接单·装卸结构', [/装船.*卸船/, /装卸各多少/], { specificity: 2 })
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function getPageCfg() { return global.EffAgentPage || {}; }
  function pageKey() { return getPageCfg().pageKey || 'master'; }
  function ctxLine(ctx) {
    return Object.keys(ctx || {}).map(function (k) { return k + '=' + ctx[k]; }).join('；') || '无';
  }
  function hashNum(str, min, max) {
    var h = 0, s = String(str || '');
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h) + s.charCodeAt(i);
    return min + (Math.abs(h) % (max - min + 1));
  }

  function extractDriver(q) {
    for (var i = 0; i < DEMO_DRIVERS.length; i++) if (q.indexOf(DEMO_DRIVERS[i]) >= 0) return DEMO_DRIVERS[i];
    if (/某司机/.test(q)) return '某司机';
    return '';
  }
  function extractShip(q) {
    for (var i = 0; i < DEMO_SHIPS.length; i++) if (q.indexOf(DEMO_SHIPS[i]) >= 0) return DEMO_SHIPS[i];
    var m = q.match(/([\u4e00-\u9fffA-Za-z0-9]{2,12}轮)/);
    return m ? m[1] : '';
  }
  function extractTopN(q) {
    var m = q.match(/Top\s*(\d+)/i) || q.match(/前\s*(\d+)/);
    return m ? Math.min(20, Math.max(1, parseInt(m[1], 10))) : 5;
  }
  function extractBerth(q) {
    var m = q.match(/(\d+)\s*号\s*泊位/) || q.match(/(\d+)\s*#\s*泊位/) || q.match(/([1-6])#泊位/) || q.match(/(\d+)号泊位/);
    return m ? (m[1] + '#泊位') : '';
  }
  function extractCargoL2(q) {
    for (var i = 0; i < DEMO_CARGO_L2.length; i++) if (q.indexOf(DEMO_CARGO_L2[i]) >= 0) return DEMO_CARGO_L2[i];
    return '';
  }
  function extractCargoL1(q) {
    for (var i = 0; i < DEMO_CARGO_L1.length; i++) if (q.indexOf(DEMO_CARGO_L1[i]) >= 0) return DEMO_CARGO_L1[i];
    return '';
  }
  function extractCargo(q) { return extractCargoL2(q) || extractCargoL1(q); }
  function extractMachine(q) {
    for (var i = 0; i < DEMO_MACHINES.length; i++) if (q.indexOf(DEMO_MACHINES[i]) >= 0) return DEMO_MACHINES[i];
    var m = q.match(/(\d+#?(?:门机|装船机|卸船机))/);
    return m ? m[1] : '';
  }
  function extractMachineType(q) {
    for (var i = 0; i < DEMO_MACHINE_TYPES.length; i++) {
      if (q.indexOf(DEMO_MACHINE_TYPES[i]) >= 0) return DEMO_MACHINE_TYPES[i];
    }
    return '';
  }
  function extractShift(q) {
    if (/白班/.test(q) && /夜班/.test(q)) return '白班+夜班';
    if (/白班/.test(q)) return '白班';
    if (/夜班/.test(q)) return '夜班';
    return '';
  }

  function entsOf(q) {
    return {
      driver: extractDriver(q), ship: extractShip(q), berth: extractBerth(q),
      cargo: extractCargo(q), cargoL1: extractCargoL1(q), cargoL2: extractCargoL2(q),
      machine: extractMachine(q), machineType: extractMachineType(q), shift: extractShift(q)
    };
  }

  /** 助手不按入口页隔离：按问句意图 / 当前快捷页签推断类型册 */
  function resolveDomain(q, e) {
    if (/偏差|差多少|对不上|填少了|填多了|交接单口径|有交接单|无交接单/.test(q)) return 'compare';
    if (e.driver || (/司机/.test(q) && !/交接单/.test(q))) return 'master';
    if (/在港|岸电|单船效率|船舶效率|船次/.test(q)) return 'ship';
    if (e.ship && /效率/.test(q)) return 'ship';
    if (/区间总|货种结构|产量对比|拐点|环比|本周.*上周|作业统计/.test(q)) return 'volume';
    if (global.__askPresetTab && PAGE_PRESETS[global.__askPresetTab]) return global.__askPresetTab;
    var pk = pageKey();
    return PAGE_PRESETS[pk] ? pk : 'master';
  }

  function routeByEntities(q, e) {
    var hasQty = /作业量|产量|多少吨|一共|合计|占比|排名|Top|对比|结构|效率|偏差|差多少|对不上|填少|填多|交接单/.test(q);
    if (!hasQty && !/解读|趋势|拐点|异常/.test(q)) return null;
    var pk = resolveDomain(q, e);

    /* v1.3.0 作业对比 / 交接单口径优先 */
    if (/偏差.*Top|偏差最大|哪些船偏差/.test(q)) return 'CMP_DIFF_TOPN';
    if (/填少了|司机偏少/.test(q)) return 'CMP_DRIVER_SHORT';
    if (/填多了|司机偏多/.test(q)) return 'CMP_DRIVER_OVER';
    if (/有交接单.*(没|无).*录入|有交接单无司机/.test(q)) return 'CMP_HANDOVER_ONLY';
    if (/有司机.*(没有|无).*交接单/.test(q)) return 'CMP_DRIVER_ONLY';
    if (/偏差超过|偏差率/.test(q)) return 'CMP_RATE_ALERT';
    if ((/交接单.*司机|司机.*交接单/.test(q) && /差|对不上/.test(q)) || (/差多少吨/.test(q) && e.ship)) {
      return e.ship ? 'CMP_SHIP_DIFF' : 'CMP_DIFF_TOPN';
    }
    if (/JJD\d+/.test(q)) return 'HO_CODE_QTY';
    if (/交接单口径/.test(q) || (/交接单/.test(q) && /一共|总量|多少吨|作业量/.test(q))) {
      if (e.ship) return 'HO_TIME_SHIP_QTY';
      if (/合同/.test(q)) return 'HO_TIME_CONTRACT_QTY';
      if (/客户|武钢|长江|鄂州|华中/.test(q)) return 'HO_TIME_CUST_QTY';
      return 'HO_TIME_TOTAL';
    }
    if (/装船.*卸船|装卸各多少/.test(q)) return 'HO_LOAD_STRUCT';

    /* 结构 / 对比 / 排行优先 */
    if (/二级货种|下各二级|结构占比/.test(q) && (e.cargoL1 || /散货|集装箱|件杂货/.test(q))) {
      return pk === 'volume' ? 'VOL_CARGO_L1_L2_STRUCT' : (pk === 'ship' ? 'SHIP_CARGO_L1_L2_STRUCT' : 'DRV_CARGO_L1_L2_STRUCT');
    }
    if (/各泊位|泊位产量对比/.test(q)) {
      return pk === 'volume' ? 'VOL_BERTH_COMPARE' : (pk === 'ship' ? 'SHIP_BERTH_COMPARE' : 'DRV_BERTH_COMPARE');
    }
    if (/泊位.*占比|占比多少/.test(q) && e.berth) {
      return pk === 'volume' ? 'VOL_BERTH_RATIO' : (pk === 'ship' ? 'SHIP_BERTH_RATIO' : 'DRV_BERTH_RATIO');
    }
    if (/泊位作业量排名|泊位.*排名|泊位Top/.test(q)) {
      return pk === 'volume' ? 'VOL_BERTH_TOPN' : (pk === 'ship' ? 'SHIP_BERTH_TOPN' : 'DRV_BERTH_TOPN');
    }
    if (/船舶作业量\s*Top|船舶产量\s*Top|船舶作业量排名/.test(q)) {
      return pk === 'volume' ? 'VOL_SHIP_TOPN_QTY' : (pk === 'ship' ? 'SHIP_SHIP_TOPN_QTY' : 'DRV_SHIP_TOPN_QTY');
    }
    if (/机械产量排名|机械.*Top|门机作业量排名/.test(q)) {
      return pk === 'volume' ? 'VOL_MACHINE_TOPN' : (pk === 'ship' ? 'SHIP_MACHINE_TOPN' : 'DRV_MACHINE_TOPN');
    }
    if ((/门机合计|装船机合计|卸船机合计/.test(q) || (/合计产量/.test(q) && e.machineType)) && e.machineType) {
      return pk === 'volume' ? 'VOL_TIME_MACHINE_TYPE_QTY' : (pk === 'ship' ? 'SHIP_TIME_MACHINE_TYPE_QTY' : 'DRV_TIME_MACHINE_TYPE_QTY');
    }

    if (pk === 'master') {
      if (e.driver && e.berth && e.cargo) return 'DRV_TIME_BERTH_CARGO_DRIVER_QTY';
      if (e.berth && e.machine) return 'DRV_TIME_BERTH_MACHINE_QTY';
      if (e.berth && e.machineType && !e.machine) return 'DRV_TIME_BERTH_MACHINE_QTY';
      if (e.ship && e.cargo) return 'DRV_TIME_SHIP_CARGO_QTY';
      if (e.ship) return 'DRV_TIME_SHIP_QTY';
      if (e.berth && e.cargo) return 'DRV_TIME_BERTH_CARGO_QTY';
      if (e.berth && e.shift === '白班+夜班') return 'DRV_BERTH_SHIFT_COMPARE';
      if (e.berth) return 'DRV_TIME_BERTH_QTY';
      if (e.machine) return 'DRV_TIME_MACHINE_QTY';
      if (e.machineType) return 'DRV_TIME_MACHINE_TYPE_QTY';
      if (e.cargoL1 && !e.cargoL2) return 'DRV_TIME_CARGO_L1_QTY';
      if (e.cargoL2) return 'DRV_TIME_CARGO_L2_QTY';
      if (e.driver && /效率/.test(q)) return 'DRV_EFF_VALUE';
      if (e.driver) return 'DRV_TOTAL_QTY';
    }
    if (pk === 'volume') {
      if (e.berth && e.machine) return 'VOL_TIME_BERTH_MACHINE_QTY';
      if (e.berth && e.machineType) return 'VOL_TIME_BERTH_MACHINE_QTY';
      if (e.ship && e.cargo) return 'VOL_TIME_SHIP_CARGO_QTY';
      if (e.ship) return 'VOL_TIME_SHIP_QTY';
      if (e.berth && e.cargo) return 'VOL_TIME_BERTH_CARGO_QTY';
      if (e.berth) return 'VOL_TIME_BERTH_QTY';
      if (e.machine) return 'VOL_TIME_MACHINE_QTY';
      if (e.machineType) return 'VOL_TIME_MACHINE_TYPE_QTY';
      if (e.cargoL1 && !e.cargoL2) return 'VOL_TIME_CARGO_L1_QTY';
      if (e.cargoL2 || e.cargo) return 'VOL_TIME_CARGO_L2_QTY';
    }
    if (pk === 'ship') {
      if (e.berth && (e.machine || e.machineType)) return 'SHIP_TIME_BERTH_MACHINE_QTY';
      if (e.ship && e.cargo) return 'SHIP_TIME_SHIP_CARGO';
      if (e.ship && /产量|作业量/.test(q)) return 'SHIP_TIME_SHIP_QTY';
      if (e.ship) return 'SHIP_ONE_EFF';
      if (e.berth && /作业量|产量/.test(q) && !/占比/.test(q)) return 'SHIP_BERTH_RATIO';
      if (e.machine) return 'SHIP_TIME_MACHINE_QTY';
      if (e.machineType) return 'SHIP_TIME_MACHINE_TYPE_QTY';
      if (e.cargoL1 && !e.cargoL2) return 'SHIP_TIME_CARGO_L1_QTY';
      if (e.cargoL2 || e.cargo) return 'SHIP_TIME_CARGO_EFF';
    }
    return null;
  }

  function matchType(q) {
    var e = entsOf(q);
    var routed = routeByEntities(q, e);
    if (routed && TYPE_DEFS[routed]) return { id: routed, def: TYPE_DEFS[routed] };

    var scores = [];
    Object.keys(TYPE_DEFS).forEach(function (id) {
      var def = TYPE_DEFS[id];
      var hit = 0;
      (def.patterns || []).forEach(function (re) { if (re.test(q)) hit += 1; });
      if (!hit) return;
      var bonus = (def.specificity || 0) * 10;
      if (def.needDriver && e.driver) bonus += 5;
      if (def.needShip && e.ship) bonus += 5;
      if (def.needBerth && e.berth) bonus += 5;
      if (def.needCargo && e.cargo) bonus += 5;
      if (def.needCargoL1 && e.cargoL1) bonus += 5;
      if (def.needMachine && e.machine) bonus += 5;
      if (def.needMachineType && e.machineType) bonus += 5;
      /* 与当前快捷页签同册略加分，便于消歧，但不拒答其它册 */
      var domain = resolveDomain(q, e);
      if (def.pages && def.pages.indexOf(domain) >= 0) bonus += 3;
      scores.push({ id: id, def: def, score: hit * 10 + bonus });
    });
    if (!scores.length) return null;
    scores.sort(function (a, b) { return b.score - a.score; });
    return scores[0];
  }

  function dimsHtml(parts) {
    return '<ul class="text-sm text-slate-700 space-y-0.5 mb-1">' + parts.filter(Boolean).map(function (p) {
      return '<li><span class="text-slate-400">' + esc(p.k) + '：</span><strong>' + esc(p.v) + '</strong></li>';
    }).join('') + '</ul>';
  }
  function head(title, typeId, line) {
    return '<div class="font-medium mb-1">' + esc(title) + '</div>' +
      '<div class="text-xs text-slate-500 mb-2">类型 ' + esc(typeId) + ' · 页面筛选：' + esc(line) + '</div>';
  }
  function qtyAnswer(title, typeId, line, dims, qty) {
    return head(title, typeId, line) + dimsHtml(dims) +
      '<div class="text-2xl font-semibold text-teal-800 mt-2">' + Number(qty).toLocaleString() +
      ' <span class="text-sm font-normal">吨</span></div>' +
      '<p class="text-xs text-slate-500 mt-2">口径：条件交集合计（吨），叠加页面审核等筛选。原型示意。</p>';
  }
  function rankAnswer(title, typeId, line, items) {
    var rows = items.map(function (it, i) {
      return '<li>' + (i + 1) + '. ' + esc(it.name) + ' · ' + esc(it.value) + '</li>';
    }).join('');
    return head(title, typeId, line) + '<ol class="list-none space-y-1">' + rows + '</ol>';
  }
  function compareAnswer(title, typeId, line, items) {
    var rows = items.map(function (it) {
      return '<li>' + esc(it.name) + '：' + esc(it.value) + '</li>';
    }).join('');
    return head(title, typeId, line) + '<ul class="list-disc pl-4 space-y-1">' + rows + '</ul>';
  }
  function ratioAnswer(title, typeId, line, berth, qty, ratio) {
    return head(title, typeId, line) + dimsHtml([{ k: '泊位', v: berth }]) +
      '<p class="mt-2">作业量约 <strong class="text-teal-800">' + Number(qty).toLocaleString() +
      '</strong> 吨，占全泊位 <strong class="text-teal-800">' + ratio + '%</strong>（示意）。</p>';
  }
  function structAnswer(title, typeId, line, l1) {
    var kids = DEMO_CARGO_L1_MAP[l1] || DEMO_CARGO_L2.slice(0, 4);
    var total = 0;
    var rows = kids.map(function (c) {
      var v = hashNum(l1 + c + line, 800, 6000);
      total += v;
      return { c: c, v: v };
    });
    var html = head(title, typeId, line) + dimsHtml([{ k: '一级货种', v: l1 }]) + '<ul class="list-disc pl-4 space-y-1 mt-2">';
    rows.forEach(function (r) {
      var pct = total ? ((r.v / total) * 100).toFixed(1) : '0';
      html += '<li>' + esc(r.c) + '：' + r.v.toLocaleString() + ' 吨（' + pct + '%）</li>';
    });
    html += '</ul>';
    return html;
  }
  function missingHtml(typeId, title, missing) {
    return '<div class="font-medium mb-1">需要补充参数</div>' +
      '<div class="text-xs text-slate-500 mb-2">类型：' + esc(typeId) + ' · ' + esc(title) + '</div>' +
      '<p>请补充：<strong>' + esc(missing.join('、')) + '</strong>。</p>' +
      '<p class="text-xs text-slate-500 mt-2">示例：「5号泊位作业量多少」「本周散货一共多少吨」「本周门机合计产量」。</p>';
  }

  function berthRankItems(seed, n) {
    return DEMO_BERTHS.slice(0, n).map(function (b) {
      return { name: b, value: hashNum(seed + b, 2000, 16000).toLocaleString() + ' 吨' };
    }).sort(function (a, b) {
      return parseInt(b.value.replace(/\D/g, ''), 10) - parseInt(a.value.replace(/\D/g, ''), 10);
    });
  }
  function shipRankItems(seed, n, asEff) {
    return DEMO_SHIPS.slice(0, n).map(function (s) {
      return {
        name: s,
        value: asEff
          ? (hashNum(seed + s, 150, 420) / 10).toFixed(1) + ' 吨/小时'
          : hashNum(seed + s, 3000, 22000).toLocaleString() + ' 吨'
      };
    });
  }
  function machineRankItems(seed, n, typeFilter) {
    var list = DEMO_MACHINES.filter(function (m) {
      return !typeFilter || m.indexOf(typeFilter) >= 0;
    });
    return list.slice(0, n).map(function (m) {
      return { name: m, value: hashNum(seed + m, 900, 9000).toLocaleString() + ' 吨' };
    });
  }

  function answerType(typeId, q, ctx, snap) {
    var cfg = getPageCfg();
    var line = ctxLine(ctx);
    var def = TYPE_DEFS[typeId] || {};
    var title = def.name || typeId;
    var e = entsOf(q);
    var topN = extractTopN(q);
    var timeLabel = (ctx && ctx['日期']) || '页面当前区间';
    var berth = e.berth || ((ctx && ctx['泊位'] && ctx['泊位'] !== '全部') ? String(ctx['泊位']).split(/[,，]/)[0] : '');
    var cargo = e.cargoL2 || e.cargo;
    var cargoL1 = e.cargoL1 || (cargo && Object.keys(DEMO_CARGO_L1_MAP).find(function (k) {
      return (DEMO_CARGO_L1_MAP[k] || []).indexOf(cargo) >= 0;
    })) || '';
    var machine = e.machine;
    var machineType = e.machineType || (machine ? (DEMO_MACHINE_TYPES.find(function (t) { return machine.indexOf(t) >= 0; }) || '') : '');

    if (typeof cfg.answerByType === 'function') {
      var custom = cfg.answerByType(typeId, {
        q: q, ctx: ctx, snap: snap, driver: e.driver, ship: e.ship, topN: topN,
        berth: berth, cargo: cargo, cargoL1: cargoL1, machine: machine, machineType: machineType
      });
      if (custom) return custom;
    }

    var missing = [];
    if (def.needDriver && !e.driver) missing.push('司机姓名');
    if (def.needShip && !e.ship) missing.push('船名');
    if (def.needBerth && !berth) missing.push('泊位');
    if (def.needCargo && !cargo) missing.push('货种');
    if (def.needCargoL1 && !cargoL1) missing.push('一级货种');
    if (def.needMachine && !machine) missing.push('机械');
    if (def.needMachineType && !machineType) missing.push('机械类型（门机/装船机/卸船机）');
    if (missing.length) return missingHtml(typeId, title, missing);

    if (/_READ$/.test(typeId) || typeId === 'VOL_CARGO_STRUCT') {
      var points = (snap && snap.points) || [];
      var html = head(title, typeId, line);
      if (points.length) {
        html += '<ul class="list-disc pl-4 space-y-1">';
        points.forEach(function (p) { html += '<li>' + esc(p) + '</li>'; });
        html += '</ul>';
      } else html += '<p>已按当前筛选读取图表快照。</p>';
      return html;
    }

    /* —— 泊位 —— */
    if (/BERTH_COMPARE$/.test(typeId)) {
      return compareAnswer(title, typeId, line, berthRankItems(typeId + line, 6));
    }
    if (/BERTH_TOPN$/.test(typeId)) {
      return rankAnswer(title, typeId, line, berthRankItems(typeId + line, topN));
    }
    if (/BERTH_RATIO$/.test(typeId)) {
      return ratioAnswer(title, typeId, line, berth, hashNum(berth + line, 2500, 12000), hashNum(berth + 'r', 8, 28));
    }
    if (/TIME_BERTH_QTY$/.test(typeId) || typeId === 'DRV_TIME_BERTH_QTY' || typeId === 'VOL_TIME_BERTH_QTY') {
      return qtyAnswer(title, typeId, line, [{ k: '时间', v: timeLabel }, { k: '泊位', v: berth }], hashNum(berth + line, 2000, 18000));
    }
    if (/TIME_BERTH_CARGO_QTY$/.test(typeId) || typeId === 'DRV_TIME_BERTH_CARGO_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '泊位', v: berth }, { k: '货种', v: cargo }
      ], hashNum(berth + cargo + line, 800, 9600));
    }
    if (/TIME_BERTH_MACHINE_QTY$/.test(typeId) || typeId === 'DRV_TIME_BERTH_MACHINE_QTY') {
      var mm = machine || (machineType ? machineType : '机械');
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '泊位', v: berth }, { k: '机械', v: mm }
      ], hashNum(berth + mm + line, 400, 7000));
    }
    if (typeId === 'DRV_BERTH_SHIFT_COMPARE') {
      return compareAnswer(title, typeId, line, [
        { name: berth + ' · 白班', value: hashNum(berth + 'd', 3000, 9000).toLocaleString() + ' 吨' },
        { name: berth + ' · 夜班', value: hashNum(berth + 'n', 2000, 7000).toLocaleString() + ' 吨' }
      ]);
    }

    /* —— 船舶 —— */
    if (/SHIP_TOPN_QTY$/.test(typeId) || typeId === 'DRV_SHIP_TOPN_QTY' || typeId === 'VOL_SHIP_TOPN_QTY' || typeId === 'SHIP_SHIP_TOPN_QTY') {
      return rankAnswer(title, typeId, line, shipRankItems(typeId + line, topN, false));
    }
    if (typeId === 'DRV_SHIP_TOPN_EFF' || typeId === 'SHIP_TOPN_EFF' || typeId === 'SHIP_TIME_CARGO_TOPN') {
      return rankAnswer(title, typeId, line, shipRankItems(typeId + cargo + line, topN, true));
    }
    if (/TIME_SHIP_QTY$/.test(typeId) || typeId === 'DRV_TIME_SHIP_QTY' || typeId === 'VOL_TIME_SHIP_QTY' || typeId === 'SHIP_TIME_SHIP_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '船舶', v: e.ship }
      ], hashNum(e.ship + line, 2000, 16000));
    }
    if (/TIME_SHIP_CARGO/.test(typeId) || typeId === 'DRV_TIME_SHIP_CARGO_QTY' || typeId === 'SHIP_TIME_SHIP_CARGO') {
      var se = (hashNum(e.ship + cargo, 150, 400) / 10).toFixed(1);
      return head(title, typeId, line) + dimsHtml([
        { k: '时间', v: timeLabel }, { k: '船舶', v: e.ship }, { k: '货种', v: cargo || '—' }
      ]) + '<p class="mt-2">作业量约 <strong class="text-teal-800">' +
        hashNum(e.ship + cargo + line, 600, 8000).toLocaleString() +
        '</strong> 吨；效率约 <strong>' + se + '</strong> 吨/小时。</p>';
    }
    if (typeId === 'SHIP_LONG_PORT' || typeId === 'SHIP_TIME_CARGO_LONG_PORT') {
      return rankAnswer(title, typeId, line, DEMO_SHIPS.slice(0, topN).map(function (s) {
        return { name: s, value: hashNum(s + 'p' + cargo, 18, 72) + ' 小时' };
      }));
    }
    if (typeId === 'SHIP_ONE_EFF') {
      return head(title, typeId, line) + '<p>船舶 <strong>' + esc(e.ship) + '</strong> 效率 ' +
        (hashNum(e.ship, 150, 400) / 10).toFixed(1) + ' 吨/小时。</p>';
    }
    if (typeId === 'SHIP_TIME_CARGO_EFF' || typeId === 'SHIP_CARGO_SLICE') {
      return head(title, typeId, line) + dimsHtml([{ k: '货种', v: cargo || cargoL1 || '当前货种' }]) +
        '<p class="mt-2">平均效率约 <strong class="text-teal-800">' +
        (hashNum(cargo + line, 150, 380) / 10).toFixed(1) +
        '</strong> 吨/小时；产量约 <strong>' +
        hashNum(cargo + 'q', 5000, 28000).toLocaleString() + '</strong> 吨。</p>';
    }
    if (typeId === 'SHIP_SHORE_RATIO' || typeId === 'SHIP_TIME_SHORE_CARGO') {
      return head(title, typeId, line) + dimsHtml(cargo ? [{ k: '货种', v: cargo }] : []) +
        '<p class="mt-2">岸电占比约 <strong class="text-teal-800">' + hashNum(cargo || 'all', 28, 52) + '%</strong>。</p>';
    }

    /* —— 货种一二级 —— */
    if (/CARGO_L1_L2_STRUCT$/.test(typeId) || typeId === 'DRV_CARGO_L1_L2_STRUCT') {
      return structAnswer(title, typeId, line, cargoL1 || '散货');
    }
    if (/TIME_CARGO_L1_QTY$/.test(typeId) || typeId === 'DRV_TIME_CARGO_L1_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '一级货种', v: cargoL1 }
      ], hashNum(cargoL1 + line, 8000, 42000));
    }
    if (/TIME_CARGO_L2_QTY$/.test(typeId) || typeId === 'DRV_TIME_CARGO_L2_QTY' || typeId === 'DRV_TIME_CARGO_QTY' || typeId === 'VOL_TIME_CARGO_QTY' || typeId === 'VOL_DAY_CARGO_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '货种', v: cargo }
      ], hashNum(cargo + line, 1500, 22000));
    }

    /* —— 机械 —— */
    if (/MACHINE_TOPN$/.test(typeId) || typeId === 'DRV_MACHINE_TOPN') {
      return rankAnswer(title, typeId, line, machineRankItems(typeId + line, topN, machineType));
    }
    if (/TIME_MACHINE_TYPE_QTY$/.test(typeId) || typeId === 'DRV_TIME_MACHINE_TYPE_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '机械类型', v: machineType }
      ], hashNum(machineType + line, 6000, 36000));
    }
    if (/TIME_MACHINE_QTY$/.test(typeId) || typeId === 'DRV_TIME_MACHINE_QTY' || typeId === 'VOL_TIME_MACHINE_QTY' || typeId === 'SHIP_TIME_MACHINE_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '机械', v: machine }
      ], hashNum(machine + line, 900, 7600));
    }

    /* —— 司机基础 —— */
    if (typeId === 'DRV_TIME_BERTH_CARGO_DRIVER_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '泊位', v: berth }, { k: '货种', v: cargo }, { k: '司机', v: e.driver }
      ], hashNum(e.driver + berth + cargo, 120, 1800));
    }
    if (typeId === 'DRV_TOTAL_QTY') {
      return qtyAnswer(title, typeId, line, [{ k: '司机', v: e.driver }], hashNum(e.driver + line, 800, 5200));
    }
    if (typeId === 'DRV_EFF_VALUE') {
      return head(title, typeId, line) + '<p>司机 <strong>' + esc(e.driver) + '</strong> 效率 ' +
        (hashNum(e.driver + 'e', 180, 420) / 10).toFixed(1) + ' 吨/小时。</p>';
    }
    if (typeId === 'DRV_TOPN_EFF' || typeId === 'DRV_TOPN_QTY' || typeId === 'DRV_ABNORMAL_QTY') {
      return rankAnswer(title, typeId, line, DEMO_DRIVERS.slice(0, topN).map(function (n) {
        return {
          name: n,
          value: typeId === 'DRV_TOPN_EFF'
            ? (hashNum(n + 'e', 200, 450) / 10).toFixed(1) + ' 吨/小时'
            : hashNum(n + 'q', 600, 4800).toLocaleString() + ' 吨'
        };
      }));
    }
    if (typeId === 'DRV_SHIFT_COMPARE' || typeId === 'VOL_SHIFT_COMPARE' || typeId === 'VOL_TIME_CARGO_SHIFT_COMPARE') {
      return compareAnswer(title, typeId, line, [
        { name: '白班', value: '产量更高（示意）' },
        { name: '夜班', value: '产量次之（示意）' }
      ]);
    }
    if (typeId === 'DRV_BERTH_SLICE') {
      return head(title, typeId, line) + '<p>泊位 <strong>' + esc(berth || '已选') + '</strong> 司机 Top3：某司机A、某司机B、某司机C。</p>';
    }
    if (typeId === 'DRV_CARGO_SLICE') {
      return head(title, typeId, line) + '<p>货种 <strong>' + esc(cargo || '当前') + '</strong> 下作业量靠前：某司机A、某司机B、某司机C。</p>';
    }
    if (typeId === 'VOL_TOTAL_QTY') {
      var totalEl = document.getElementById('kpiTotal');
      var totalTxt = (totalEl && totalEl.textContent) ? totalEl.textContent : hashNum(line, 20000, 68000).toLocaleString();
      return head(title, typeId, line) + '<div class="text-2xl font-semibold text-teal-800">' + esc(totalTxt) +
        ' <span class="text-sm font-normal">吨</span></div>';
    }
    if (typeId === 'VOL_PERIOD_COMPARE') {
      return head(title, typeId, line) + '<p>本周相对上周 <strong class="text-teal-800">+6.8%</strong>（示意）。</p>';
    }
    if (typeId === 'VOL_DAY_DETAIL') {
      return qtyAnswer(title, typeId, line, [{ k: '日期', v: '问句指定日/今天' }], hashNum(q + line, 1800, 9600));
    }
    if (typeId === 'VOL_TIME_SHIFT_CARGO_QTY') {
      return qtyAnswer(title, typeId, line, [
        { k: '时间', v: timeLabel }, { k: '班次', v: e.shift || '页面班次' }, { k: '货种', v: cargo }
      ], hashNum(cargo + e.shift + line, 800, 12000));
    }

    /* —— v1.3.0 作业对比 / 交接单 —— */
    if (typeId.indexOf('CMP_') === 0 || typeId.indexOf('HO_') === 0) {
      var winNote = '开班日按页面筛选；含止日夜班时物理截止次日 08:00（交接班）';
      if (typeId === 'CMP_SHIP_DIFF' || typeId === 'CMP_TRIPLE_DIFF') {
        var ho = hashNum((e.ship || 'ship') + 'ho' + line, 2000, 8000);
        var dr = hashNum((e.ship || 'ship') + 'dr' + line, 600, 3500);
        var diff = ho - dr;
        var rate = (diff / ho * 100).toFixed(1);
        return head(title, typeId, line) + dimsHtml([
          { k: '船舶', v: e.ship || '—' },
          { k: '时间窗口', v: winNote },
          { k: '口径', v: '差额=交接单−司机' }
        ]) + '<p class="mt-2">交接单 <strong class="text-teal-800">' + ho.toLocaleString() +
          '</strong> 吨；司机录入 <strong>' + dr.toLocaleString() +
          '</strong> 吨；差额 <strong class="text-amber-700">' + (diff > 0 ? '+' : '') + diff.toLocaleString() +
          '</strong> 吨（偏差率 ' + rate + '%）。</p>';
      }
      if (typeId === 'CMP_DIFF_TOPN' || typeId === 'CMP_DRIVER_SHORT' || typeId === 'CMP_DRIVER_OVER') {
        var items = DEMO_SHIPS.slice(0, topN).map(function (s, i) {
          var h = hashNum(s + 'h' + line, 1500, 5000);
          var d = hashNum(s + 'd' + line, 400, 2800);
          var df = typeId === 'CMP_DRIVER_OVER' ? (d - h) : (h - d);
          return { name: s, value: (df > 0 ? '+' : '') + df.toLocaleString() + ' 吨' };
        });
        return rankAnswer(title, typeId, line, items) +
          '<p class="text-xs text-slate-500 mt-2">' + esc(winNote) + ' · 差额=交接单−司机</p>';
      }
      if (typeId === 'CMP_HANDOVER_ONLY') {
        return rankAnswer(title, typeId, line, DEMO_SHIPS.slice(0, Math.min(3, topN)).map(function (s) {
          return { name: s, value: '交接单 ' + hashNum(s + 'only', 800, 4000).toLocaleString() + ' 吨 · 司机 0' };
        }));
      }
      if (typeId === 'CMP_DRIVER_ONLY') {
        return rankAnswer(title, typeId, line, DEMO_SHIPS.slice(3, 3 + Math.min(3, topN)).map(function (s) {
          return { name: s, value: '司机 ' + hashNum(s + 'donly', 500, 2000).toLocaleString() + ' 吨 · 无交接单' };
        }));
      }
      if (typeId === 'CMP_RATE_ALERT') {
        return head(title, typeId, line) + '<p>按阈值筛选后，示意 ' +
          DEMO_SHIPS.slice(0, 2).map(function (s) { return esc(s); }).join('、') +
          ' 偏差率超过阈值（原型）。</p><p class="text-xs text-slate-500 mt-1">' + esc(winNote) + '</p>';
      }
      if (typeId === 'HO_TIME_TOTAL') {
        return qtyAnswer(title, typeId, line, [
          { k: '数据来源', v: '交接单' }, { k: '时间窗口', v: winNote }
        ], hashNum('ho_total' + line, 12000, 48000));
      }
      if (typeId === 'HO_TIME_SHIP_QTY') {
        return qtyAnswer(title, typeId, line, [
          { k: '数据来源', v: '交接单' }, { k: '船舶', v: e.ship }, { k: '时间窗口', v: winNote }
        ], hashNum(e.ship + 'ho' + line, 2000, 16000));
      }
      if (typeId === 'HO_TIME_CUST_QTY') {
        return qtyAnswer(title, typeId, line, [
          { k: '数据来源', v: '交接单' }, { k: '客户', v: '当前问句客户' }, { k: '时间窗口', v: winNote }
        ], hashNum('cust' + line, 5000, 30000));
      }
      if (typeId === 'HO_TIME_CONTRACT_QTY') {
        return qtyAnswer(title, typeId, line, [
          { k: '数据来源', v: '交接单' }, { k: '合同', v: '当前问句合同' }, { k: '时间窗口', v: winNote }
        ], hashNum('ct' + line, 3000, 20000));
      }
      if (typeId === 'HO_CODE_QTY') {
        var code = (q.match(/JJD\d+/) || ['JJD示例单号'])[0];
        return qtyAnswer(title, typeId, line, [{ k: '交接单号', v: code }], hashNum(code, 500, 5000));
      }
      if (typeId === 'HO_LOAD_STRUCT') {
        return compareAnswer(title, typeId, line, [
          { name: '装船', value: hashNum('ld' + line, 3000, 12000).toLocaleString() + ' 吨' },
          { name: '卸船', value: hashNum('ul' + line, 4000, 15000).toLocaleString() + ' 吨' },
          { name: '装卸', value: hashNum('lu' + line, 1000, 6000).toLocaleString() + ' 吨' }
        ]);
      }
    }

    return head(title, typeId, line) + '<p>已按枚举类型作答（原型示意）。</p>';
  }

  var PRESET_TAB_META = [
    { key: 'master', label: '司机效率' },
    { key: 'volume', label: '作业统计' },
    { key: 'ship', label: '船舶效率' },
    { key: 'compare', label: '作业对比' }
  ];

  function recommendHtml() {
    var list = [];
    PRESET_TAB_META.forEach(function (tab) {
      var arr = PAGE_PRESETS[tab.key] || [];
      if (arr[0]) list.push(arr[0]);
      if (arr[1]) list.push(arr[1]);
    });
    return '<ul class="list-disc pl-4 space-y-1 text-xs mt-2">' + list.slice(0, 6).map(function (x) {
      return '<li>' + esc(x.label) + '（' + esc(x.q) + '）</li>';
    }).join('') + '</ul>';
  }
  function rejectAnswer(q) {
    return '<div class="font-medium mb-1 text-amber-800">暂不支持该问法</div>' +
      '<div class="text-xs text-slate-500 mb-2">未命中枚举类型 · 已拒绝编造答案</div>' +
      '<p>你问的是：「' + esc(q) + '」。</p>' +
      '<p class="mt-2 text-xs text-slate-600">你可以问：</p>' + recommendHtml();
  }
  function defaultAnswer(q, typeId) {
    var cfg = getPageCfg();
    var ctx = typeof cfg.getFilterContext === 'function' ? (cfg.getFilterContext() || {}) : {};
    var snap = typeof cfg.getChartSnapshot === 'function' ? (cfg.getChartSnapshot() || {}) : {};
    if (typeId && TYPE_DEFS[typeId]) {
      global.__askLastTypeId = typeId;
      return answerType(typeId, q, ctx, snap);
    }
    var matched = matchType(q);
    if (!matched) return rejectAnswer(q);
    global.__askLastTypeId = matched.id;
    return answerType(matched.id, q, ctx, snap);
  }

  function loadMine() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; } }
  function saveMine(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list || [])); }

  function buildContextHtml() {
    var cfg = getPageCfg();
    var ctx = typeof cfg.getFilterContext === 'function' ? (cfg.getFilterContext() || {}) : {};
    var lines = ['<div class="text-xs font-medium text-slate-700 mb-1">当前筛选上下文</div>', '<ul class="text-xs text-slate-600 space-y-0.5">'];
    Object.keys(ctx).forEach(function (k) {
      lines.push('<li><span class="text-slate-400">' + esc(k) + '：</span>' + esc(ctx[k]) + '</li>');
    });
    if (!Object.keys(ctx).length) lines.push('<li class="text-slate-400">暂无筛选信息</li>');
    lines.push('</ul>');
    lines.push('<div class="mt-2 text-[11px] text-teal-800 bg-teal-50 rounded-lg px-2 py-1.5">助手统一可答三册问句（司机效率 / 作业统计 / 船舶效率），不按入口页拒答。例：某司机本周作业总量；5号泊位作业量多少。</div>');
    return lines.join('');
  }
  function refreshContextBanner() {
    var el = document.getElementById('askContextBanner');
    if (el) el.innerHTML = buildContextHtml();
  }
  function ensurePresetTab() {
    var pk = pageKey();
    if (!global.__askPresetTab || !PAGE_PRESETS[global.__askPresetTab]) {
      global.__askPresetTab = PAGE_PRESETS[pk] ? pk : 'master';
    }
    return global.__askPresetTab;
  }
  function renderPresetChips() {
    var tab = ensurePresetTab();
    var tabsEl = document.getElementById('askPresetTabs');
    var box = document.getElementById('askChipsPreset');
    if (tabsEl) {
      tabsEl.innerHTML = PRESET_TAB_META.map(function (t) {
        var active = t.key === tab ? ' is-active' : '';
        return '<button type="button" class="ask-preset-tab' + active + '" data-tab="' + t.key + '">' + esc(t.label) + '</button>';
      }).join('');
      tabsEl.querySelectorAll('.ask-preset-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
          global.__askPresetTab = btn.getAttribute('data-tab');
          renderPresetChips();
        });
      });
    }
    if (!box) return;
    var list = PAGE_PRESETS[tab] || PAGE_PRESETS.master;
    box.innerHTML = list.map(function (item) {
      return '<button type="button" class="ask-chip" data-q="' + esc(item.q) + '" data-typeid="' + esc(item.typeId || '') + '">' + esc(item.label) + '</button>';
    }).join('');
    box.querySelectorAll('.ask-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        runQuery(btn.getAttribute('data-q'), btn.getAttribute('data-typeid') || '');
      });
    });
  }
  function renderMyShortcuts() {
    var box = document.getElementById('askChipsMine');
    if (!box) return;
    var mine = loadMine();
    box.innerHTML = '';
    if (!mine.length) {
      box.innerHTML = '<span class="text-xs text-slate-400">暂无，可将已成功匹配的问法存为快捷</span>';
      return;
    }
    mine.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ask-chip';
      btn.innerHTML = '<span class="chip-run">' + esc(item.name) + '</span><span class="chip-edit" title="修改"><i class="fa-solid fa-pen"></i></span>';
      btn.querySelector('.chip-run').addEventListener('click', function (ev) { ev.stopPropagation(); runQuery(item.query); });
      btn.querySelector('.chip-edit').addEventListener('click', function (ev) { ev.stopPropagation(); openShortcutEditor(item.id); });
      box.appendChild(btn);
    });
  }
  function appendUser(text) {
    var chat = document.getElementById('askChat');
    if (!chat) return;
    var div = document.createElement('div');
    div.className = 'flex justify-end';
    div.innerHTML = '<div class="bubble-user px-3 py-2 text-sm max-w-[90%]">' + esc(text) + '</div>';
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }
  function appendBot(html) {
    var chat = document.getElementById('askChat');
    if (!chat) return;
    var div = document.createElement('div');
    div.className = 'flex justify-start';
    div.innerHTML = '<div class="bubble-bot px-3 py-2 text-sm max-w-[95%] leading-relaxed">' + html + '</div>';
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }
  function runQuery(q, typeId) {
    q = (q || '').trim();
    if (!q) return;
    global.__askLastQ = q;
    refreshContextBanner();
    appendUser(q);
    setTimeout(function () { appendBot(defaultAnswer(q, typeId || '')); }, 260);
  }
  function openAsk(prefill) {
    document.getElementById('askMask').classList.add('open');
    document.getElementById('askDrawer').classList.add('open');
    var pk = pageKey();
    global.__askPresetTab = PAGE_PRESETS[pk] ? pk : 'master';
    refreshContextBanner();
    renderPresetChips();
    renderMyShortcuts();
    var chat = document.getElementById('askChat');
    if (chat && !chat.dataset.inited) {
      chat.dataset.inited = '1';
      appendBot(
        '你好，我是<strong>效率智能机器人</strong>。' +
        '快捷问句按「司机效率 / 作业统计 / 船舶效率 / 作业对比」页签浏览，<strong>不限制当前分析页</strong>，命中枚举即可作答；对比类按开班日至次日 08:00。' +
        '<div class="text-[11px] text-slate-500 mt-2">示例：某司机本周作业总量；5号泊位作业量多少；单船效率 Top5</div>'
      );
    }
    if (prefill) runQuery(prefill);
  }
  function closeAsk() {
    document.getElementById('askMask').classList.remove('open');
    document.getElementById('askDrawer').classList.remove('open');
    document.getElementById('askDrawer').classList.remove('fullscreen');
    global.__askFullscreen = false;
    var btn = document.getElementById('askFullBtn');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-expand mr-1"></i>全屏';
  }
  function toggleAskFullscreen() {
    var drawer = document.getElementById('askDrawer');
    global.__askFullscreen = !global.__askFullscreen;
    drawer.classList.toggle('fullscreen', global.__askFullscreen);
    var btn = document.getElementById('askFullBtn');
    if (btn) {
      btn.innerHTML = global.__askFullscreen
        ? '<i class="fa-solid fa-compress mr-1"></i>退出全屏'
        : '<i class="fa-solid fa-expand mr-1"></i>全屏';
    }
  }
  function sendAsk(e) {
    if (e && e.preventDefault) e.preventDefault();
    var input = document.getElementById('askInput');
    var q = (input && input.value || '').trim();
    if (!q) return false;
    if (input) input.value = '';
    runQuery(q);
    return false;
  }
  function openShortcutEditor(id) {
    global.__shortcutEditId = id || null;
    var modal = document.getElementById('shortcutModal');
    if (!modal) return;
    modal.style.display = 'flex';
    var title = document.getElementById('shortcutModalTitle');
    var nameEl = document.getElementById('shortcutName');
    var queryEl = document.getElementById('shortcutQuery');
    var mine = loadMine();
    if (id) {
      var item = mine.find(function (x) { return x.id === id; });
      title.textContent = '修改快捷名称';
      nameEl.value = item ? item.name : '';
      queryEl.value = item ? item.query : '';
      queryEl.readOnly = true;
      queryEl.classList.add('bg-slate-50');
    } else {
      title.textContent = '创建快捷查询';
      nameEl.value = '';
      queryEl.value = global.__askLastQ || '';
      queryEl.readOnly = false;
      queryEl.classList.remove('bg-slate-50');
    }
    nameEl.focus();
  }
  function closeShortcutEditor() {
    var modal = document.getElementById('shortcutModal');
    if (modal) modal.style.display = 'none';
    global.__shortcutEditId = null;
  }
  function commitShortcut() {
    var name = (document.getElementById('shortcutName').value || '').trim();
    var query = (document.getElementById('shortcutQuery').value || '').trim();
    if (!name) { if (typeof showToast === 'function') showToast('请填写快捷名称', 'err'); return; }
    if (!query) { if (typeof showToast === 'function') showToast('请填写查询问法', 'err'); return; }
    if (!matchType(query)) {
      if (typeof showToast === 'function') showToast('该问法未命中枚举类型，无法保存', 'err');
      return;
    }
    var mine = loadMine();
    if (global.__shortcutEditId) {
      mine = mine.map(function (x) {
        if (x.id === global.__shortcutEditId) return { id: x.id, name: name, query: x.query };
        return x;
      });
      if (typeof showToast === 'function') showToast('快捷名称已更新');
    } else {
      if (mine.some(function (x) { return x.name === name; })) {
        if (typeof showToast === 'function') showToast('名称已存在，请更换', 'err');
        return;
      }
      mine.push({ id: 's' + Date.now(), name: name, query: query });
      if (typeof showToast === 'function') showToast('快捷已创建');
    }
    saveMine(mine);
    renderMyShortcuts();
    closeShortcutEditor();
  }
  function saveCurrentAsShortcut() {
    if (!global.__askLastQ) {
      if (typeof showToast === 'function') showToast('请先发起一次问数', 'err');
      return;
    }
    if (!matchType(global.__askLastQ)) {
      if (typeof showToast === 'function') showToast('上次问法未命中类型，不能存快捷', 'err');
      return;
    }
    openShortcutEditor();
    document.getElementById('shortcutQuery').value = global.__askLastQ;
  }

  global.EffAgent = {
    openAsk: openAsk, closeAsk: closeAsk, toggleAskFullscreen: toggleAskFullscreen,
    sendAsk: sendAsk, runQuery: runQuery, openShortcutEditor: openShortcutEditor,
    closeShortcutEditor: closeShortcutEditor, commitShortcut: commitShortcut,
    saveCurrentAsShortcut: saveCurrentAsShortcut, refreshContextBanner: refreshContextBanner,
    mountDrawerShell: function () { renderPresetChips(); renderMyShortcuts(); refreshContextBanner(); },
    appendBot: appendBot, appendUser: appendUser, matchType: matchType, TYPE_DEFS: TYPE_DEFS
  };
  global.openAsk = openAsk;
  global.closeAsk = closeAsk;
  global.toggleAskFullscreen = toggleAskFullscreen;
  global.sendAsk = sendAsk;
  global.openShortcutEditor = openShortcutEditor;
  global.closeShortcutEditor = closeShortcutEditor;
  global.commitShortcut = commitShortcut;
  global.saveCurrentAsShortcut = saveCurrentAsShortcut;
})(window);
