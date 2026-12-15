/**
 * v1.3.0 船舶作业对比 · 交接单总量（基准）vs 司机录入总量
 * 聚合键：客户 + 合同 + 船舶
 */
(function (global) {
  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function dayOf(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  /**
   * 司机作业 / 开班日筛选边界（交接班 08:00）：
   * 开班日 D 白班 [D 08:00, D 20:00)；夜班 [D 20:00, D+1 08:00)
   * 筛选「开班日起～止」含止日夜班 → 物理窗口 [起日 08:00, 止日次日 08:00)
   */
  function addDaysYmd(ymd, delta) {
    if (!ymd) return '';
    var p = String(ymd).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + delta);
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function physicalWindow(dateFrom, dateTo) {
    return {
      fromAt: dateFrom ? (dateFrom + 'T08:00') : '',
      toAtExclusive: dateTo ? (addDaysYmd(dateTo, 1) + 'T08:00') : ''
    };
  }

  function overlapsWindow(startAt, endAt, win) {
    if (!win.fromAt && !win.toAtExclusive) return true;
    var s = startAt || '';
    var e = endAt || startAt || '';
    if (win.fromAt && e && e < win.fromAt) return false;
    if (win.toAtExclusive && s && s >= win.toAtExclusive) return false;
    return true;
  }

  function makeKey(customerId, contractId, shipName) {
    return [customerId || '', contractId || '', shipName || ''].join('\0');
  }

  function ensureBucket(map, key, meta) {
    if (!map[key]) {
      map[key] = {
        customerId: meta.customerId || '',
        customerName: meta.customerName || '',
        contractId: meta.contractId || '',
        contractName: meta.contractName || '',
        shipId: meta.shipId || '',
        shipName: meta.shipName || '',
        berthNames: {},
        handoverCodes: [],
        handoverQty: 0,
        driverQty: 0,
        dateFrom: '',
        dateTo: ''
      };
    }
    return map[key];
  }

  function touchDate(bucket, d) {
    if (!d) return;
    if (!bucket.dateFrom || d < bucket.dateFrom) bucket.dateFrom = d;
    if (!bucket.dateTo || d > bucket.dateTo) bucket.dateTo = d;
  }

  function aggregateHandover(filters) {
    var H = global.ShipHandoverDemo;
    var map = {};
    if (!H) return map;
    var win = physicalWindow(filters.dateFrom, filters.dateTo);
    (H.loadAll() || []).forEach(function (row) {
      if (filters.codeKw) {
        var code = String(row.code || '').toLowerCase();
        if (code.indexOf(filters.codeKw) < 0) return;
      }
      if (filters.shipName && row.shipName !== filters.shipName) return;
      if (filters.berth && row.berthName !== filters.berth) return;
      if (!overlapsWindow(row.startAt, row.endAt, win)) return;
      var d0 = dayOf(row.startAt);
      var d1 = dayOf(row.endAt) || d0;

      var key = makeKey(row.customerId, row.contractId, row.shipName);
      var b = ensureBucket(map, key, {
        customerId: row.customerId,
        customerName: row.customerName,
        contractId: row.contractId,
        contractName: row.contractName,
        shipId: row.shipId,
        shipName: row.shipName
      });
      b.handoverQty = round2(b.handoverQty + (Number(row.qty) || 0));
      if (row.berthName) b.berthNames[row.berthName] = true;
      if (row.code && b.handoverCodes.indexOf(row.code) < 0) b.handoverCodes.push(row.code);
      touchDate(b, d0);
      touchDate(b, d1);
    });
    return map;
  }

  function aggregateDriver(filters, map) {
    var S = global.WorkStatSheetStore;
    if (!S) return map;
    (S.listSheets() || []).forEach(function (sheet) {
      if (filters.dateFrom && sheet.date < filters.dateFrom) return;
      if (filters.dateTo && sheet.date > filters.dateTo) return;
      (sheet.units || []).forEach(function (unit) {
        if (filters.berth && unit.berth !== filters.berth) return;
        if (!unit.customerId || !unit.contractId) return;
        (unit.rows || []).forEach(function (r) {
          var v = S.resolveVessel(unit, r);
          var shipName = (v && v.name) || '';
          if (!shipName) return;
          if (filters.shipName && shipName !== filters.shipName) return;
          var key = makeKey(unit.customerId, unit.contractId, shipName);
          var b = ensureBucket(map, key, {
            customerId: unit.customerId,
            customerName: unit.customerName,
            contractId: unit.contractId,
            contractName: unit.contractName,
            shipId: (v && v.id) || unit.vesselId || '',
            shipName: shipName
          });
          b.driverQty = round2(b.driverQty + (Number(r.qty) || 0));
          if (unit.berth) b.berthNames[unit.berth] = true;
          touchDate(b, sheet.date);
        });
      });
    });
    return map;
  }

  function toRows(map) {
    return Object.keys(map).map(function (k) {
      var b = map[k];
      var handoverQty = round2(b.handoverQty);
      var driverQty = round2(b.driverQty);
      var diff = round2(handoverQty - driverQty);
      var rate = handoverQty === 0 ? null : round2((diff / handoverQty) * 100);
      return {
        customerId: b.customerId,
        customerName: b.customerName,
        contractId: b.contractId,
        contractName: b.contractName,
        shipId: b.shipId,
        shipName: b.shipName,
        berths: Object.keys(b.berthNames).sort(),
        handoverCodes: b.handoverCodes.slice().sort(),
        handoverQty: handoverQty,
        driverQty: driverQty,
        diff: diff,
        diffRate: rate,
        dateFrom: b.dateFrom,
        dateTo: b.dateTo
      };
    }).sort(function (a, b) {
      if (Math.abs(b.diff) !== Math.abs(a.diff)) return Math.abs(b.diff) - Math.abs(a.diff);
      return String(a.shipName).localeCompare(String(b.shipName), 'zh');
    });
  }

  /** 船舶必选；其余可选。以交接单为锚：至少有一侧数据的客户+合同+船 */
  function query(filters) {
    filters = filters || {};
    filters.codeKw = String(filters.codeKw || '').trim().toLowerCase();
    filters.shipName = String(filters.shipName || '').trim();
    filters.berth = String(filters.berth || '').trim();
    filters.dateFrom = String(filters.dateFrom || '').trim();
    filters.dateTo = String(filters.dateTo || '').trim();
    if (!filters.shipName) {
      return { ok: false, msg: '请选择船舶', rows: [] };
    }
    var map = aggregateHandover(filters);
    aggregateDriver(filters, map);
    /* 仅保留选定船舶 */
    Object.keys(map).forEach(function (k) {
      if (map[k].shipName !== filters.shipName) delete map[k];
    });
    return { ok: true, rows: toRows(map) };
  }

  function shipOptions() {
    var names = {};
    var H = global.ShipHandoverDemo;
    var S = global.WorkStatSheetStore;
    if (H) {
      (H.SHIPS || []).forEach(function (s) { if (s.name) names[s.name] = true; });
      (H.loadAll() || []).forEach(function (r) { if (r.shipName) names[r.shipName] = true; });
    }
    if (S) {
      (S.listSheets() || []).forEach(function (sheet) {
        (sheet.units || []).forEach(function (unit) {
          if (unit.vesselName) names[unit.vesselName] = true;
          (unit.rows || []).forEach(function (r) {
            var v = S.resolveVessel(unit, r);
            if (v && v.name) names[v.name] = true;
          });
        });
      });
    }
    return Object.keys(names).sort(function (a, b) {
      return a.localeCompare(b, 'zh');
    }).map(function (n) { return { id: n, name: n }; });
  }

  function berthOptions() {
    var names = {};
    var H = global.ShipHandoverDemo;
    var S = global.WorkStatSheetStore;
    if (H) {
      (H.BERTHS || []).forEach(function (b) { if (b.name) names[b.name] = true; });
    }
    if (S && S.BERTH_MACHINES) {
      Object.keys(S.BERTH_MACHINES).forEach(function (b) { names[b] = true; });
    }
    return Object.keys(names).sort(function (a, b) {
      return a.localeCompare(b, 'zh');
    });
  }

  global.ShipOpsCompareDemo = {
    query: query,
    shipOptions: shipOptions,
    berthOptions: berthOptions
  };
})(window);
