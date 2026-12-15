/**
 * v1.3.0 船舶交接单 · 演示主数据 + localStorage 单据
 */
(function (global) {
  var STORAGE_KEY = 'tos_v130_ship_handover_v4';

  var CUSTOMERS = [
    { id: 'c001', name: '武钢物流有限公司' },
    { id: 'c002', name: '长江航运集团' },
    { id: 'c003', name: '鄂州港务公司' },
    { id: 'c004', name: '华中能源贸易' }
  ];

  var CONTRACTS = [
    { id: 'ct001', customerId: 'c001', name: 'HT-2026-WG-001 煤炭中转' },
    { id: 'ct002', customerId: 'c001', name: 'HT-2026-WG-018 矿石装卸' },
    { id: 'ct003', customerId: 'c002', name: 'HT-2026-CJ-003 件杂货' },
    { id: 'ct004', customerId: 'c002', name: 'HT-2026-CJ-011 集装箱驳运' },
    { id: 'ct005', customerId: 'c003', name: 'HT-2026-EZ-002 散货包干' },
    { id: 'ct006', customerId: 'c004', name: 'HT-2026-HZ-007 硫矿作业' }
  ];

  var SHIPS = [
    { id: 's001', name: '长航货001' },
    { id: 's002', name: '江海联运02' },
    { id: 's003', name: '武港散货03' },
    { id: 's004', name: '远航货轮' },
    { id: 's005', name: '江海货005' }
  ];

  var BERTHS = [
    { id: 'b1', name: '1#泊位' },
    { id: 'b2', name: '2#泊位' },
    { id: 'b3', name: '3#泊位' },
    { id: 'b4', name: '4#泊位' },
    { id: 'b5', name: '5#泊位' },
    { id: 'b6', name: '6#泊位' }
  ];

  /* 船舶装卸（沿用调度装/卸枚举） */
  var LOAD_OPTS = (global.ShipOpsDemo && ShipOpsDemo.LOAD_OPTS)
    ? ShipOpsDemo.LOAD_OPTS.slice()
    : ['装船', '卸船', '装卸'];

  function cargoTree() {
    if (global.CargoCascade && CargoCascade.TREE && CargoCascade.TREE.length) return CargoCascade.TREE;
    return [
      { name: '散货', children: ['氧化钙', '氮磷肥', '硫矿', '磷矿'] },
      { name: '集装箱', children: ['20尺标箱', '40尺高箱'] },
      { name: '件杂货', children: ['钢材', '设备件'] }
    ];
  }

  function cargoClasses() {
    return cargoTree().map(function (g) { return { id: g.name, name: g.name }; });
  }

  function cargosOf(cargoClass) {
    var tree = cargoTree();
    for (var i = 0; i < tree.length; i++) {
      if (tree[i].name === cargoClass) {
        return (tree[i].children || []).map(function (n) { return { id: n, name: n }; });
      }
    }
    return [];
  }

  function loadOptions() {
    return LOAD_OPTS.map(function (n) { return { id: n, name: n }; });
  }

  function pad(n, w) {
    var s = String(n);
    while (s.length < (w || 2)) s = '0' + s;
    return s;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  function loadAll() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function saveAll(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list || []));
  }

  function nextCode() {
    var stamp = todayStamp();
    var prefix = 'JJD' + stamp;
    var max = 0;
    loadAll().forEach(function (row) {
      var code = String(row.code || '');
      if (code.indexOf(prefix) === 0) {
        var n = parseInt(code.slice(prefix.length), 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
    return prefix + pad(max + 1, 3);
  }

  function seedIfEmpty() {
    if (loadAll().length) return;
    var now = new Date();
    var start = new Date(now.getTime() - 36 * 3600 * 1000);
    var end = new Date(now.getTime() - 12 * 3600 * 1000);
    function iso(d) {
      /* 精确到分，供 datetime-local 回填 */
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    var start2 = new Date(now.getTime() - 60 * 3600 * 1000);
    var end2 = new Date(now.getTime() - 28 * 3600 * 1000);
    saveAll([
      {
        id: 'h_demo_1',
        code: 'JJD' + todayStamp() + '001',
        customerId: 'c001',
        customerName: '武钢物流有限公司',
        contractId: 'ct001',
        contractName: 'HT-2026-WG-001 煤炭中转',
        shipId: 's001',
        shipName: '长航货001',
        berthId: 'b5',
        berthName: '5#泊位',
        cargoClass: '散货',
        cargoName: '氧化钙',
        loadType: '卸船',
        startAt: iso(start),
        endAt: iso(end),
        qty: 3280,
        attachments: [{ name: '交接确认单.pdf', size: '256KB' }],
        updatedAt: now.toISOString()
      },
      {
        id: 'h_demo_2',
        code: 'JJD' + todayStamp() + '002',
        customerId: 'c002',
        customerName: '长江航运集团',
        contractId: 'ct003',
        contractName: 'HT-2026-CJ-003 件杂货',
        shipId: 's002',
        shipName: '江海联运02',
        berthId: 'b2',
        berthName: '2#泊位',
        cargoClass: '件杂货',
        cargoName: '钢材',
        loadType: '装船',
        startAt: iso(start2),
        endAt: iso(end2),
        qty: 1560,
        attachments: [],
        updatedAt: now.toISOString()
      }
    ]);
  }

  function findById(id) {
    return loadAll().find(function (x) { return x.id === id; }) || null;
  }

  function upsert(row) {
    var list = loadAll();
    var idx = list.findIndex(function (x) { return x.id === row.id; });
    row.updatedAt = new Date().toISOString();
    if (idx >= 0) list[idx] = row;
    else list.unshift(row);
    saveAll(list);
    return row;
  }

  function remove(id) {
    saveAll(loadAll().filter(function (x) { return x.id !== id; }));
  }

  function contractsOf(customerId) {
    return CONTRACTS.filter(function (c) { return c.customerId === customerId; });
  }

  seedIfEmpty();

  global.ShipHandoverDemo = {
    CUSTOMERS: CUSTOMERS,
    CONTRACTS: CONTRACTS,
    SHIPS: SHIPS,
    BERTHS: BERTHS,
    LOAD_OPTS: LOAD_OPTS,
    loadAll: loadAll,
    findById: findById,
    upsert: upsert,
    remove: remove,
    nextCode: nextCode,
    contractsOf: contractsOf,
    cargoClasses: cargoClasses,
    cargosOf: cargosOf,
    loadOptions: loadOptions
  };
})(window);
