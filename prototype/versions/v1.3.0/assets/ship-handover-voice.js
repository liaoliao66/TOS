/**
 * v1.3.0 交接单 · 语音一句拆槽（原型示意）
 */
(function (global) {
  var D = function () { return global.ShipHandoverDemo; };

  var CN_NUM = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function todayParts() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, day: d.getDate() };
  }

  function toLocal(y, m, day, h, min) {
    return y + '-' + pad(m) + '-' + pad(day) + 'T' + pad(h) + ':' + pad(min || 0);
  }

  function parseCnInt(text) {
    if (!text) return null;
    var arabic = String(text).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    if (arabic) return Number(arabic[1]);
    var s = String(text).replace(/吨|作业量|改为|改成/g, '');
    if (!/[零一二两三四五六七八九十百千万]/.test(s)) return null;
    var total = 0, section = 0, number = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (CN_NUM[ch] != null) { number = CN_NUM[ch]; continue; }
      if (ch === '十') { section += (number || 1) * 10; number = 0; continue; }
      if (ch === '百') { section += (number || 1) * 100; number = 0; continue; }
      if (ch === '千') { section += (number || 1) * 1000; number = 0; continue; }
      if (ch === '万') { total += (section + number) * 10000; section = 0; number = 0; }
    }
    var n = total + section + number;
    return n > 0 ? n : null;
  }

  function normalize(text) {
    return String(text || '')
      .replace(/幺/g, '1')
      .replace(/两/g, '二')
      .replace(/号泊位/g, '#泊位')
      .replace(/号泊/g, '#泊')
      .replace(/\s+/g, '');
  }

  function findAll(list, text, nameKey) {
    var hits = [];
    (list || []).forEach(function (item) {
      var name = item[nameKey || 'name'] || '';
      if (name && text.indexOf(name.replace(/\s+/g, '')) >= 0) hits.push(item);
    });
    return hits;
  }

  function findLoose(list, text, aliases) {
    var hits = findAll(list, text);
    if (hits.length) return hits;
    (list || []).forEach(function (item) {
      var name = item.name || '';
      var shortName = name.replace(/有限公司|集团|公司/g, '');
      if (shortName && shortName.length >= 2 && text.indexOf(shortName) >= 0) hits.push(item);
    });
    if (hits.length) return hits;
    if (aliases) {
      Object.keys(aliases).forEach(function (k) {
        if (text.indexOf(k) >= 0) {
          list.forEach(function (item) {
            if (item.name.indexOf(aliases[k]) >= 0 || item.id === aliases[k]) hits.push(item);
          });
        }
      });
    }
    return hits;
  }

  function parseLoadType(text) {
    if (/又装又卸|装卸/.test(text)) return '装卸';
    if (/卸船|卸货/.test(text)) return '卸船';
    if (/装船|装货/.test(text)) return '装船';
    return '';
  }

  function parseHourToken(token) {
    if (!token) return null;
    var m = String(token).match(/(\d{1,2})/);
    if (m) return Number(m[1]);
    var n = parseCnInt(token);
    return n != null && n <= 24 ? n : null;
  }

  function parsePeriod(text) {
    var t = todayParts();
    var y = t.y, m = t.m, day = t.day;
    var dm = text.match(/(\d{1,2})月(\d{1,2})日/);
    if (dm) { m = Number(dm[1]); day = Number(dm[2]); }
    var range = text.match(/(?:今天|今日)?([零一二三四五六七八九十\d]{1,3})点(?:到|至|-)([零一二三四五六七八九十\d]{1,3})点/);
    if (!range) return { startAt: '', endAt: '' };
    var h1 = parseHourToken(range[1]);
    var h2 = parseHourToken(range[2]);
    if (h1 == null || h2 == null) return { startAt: '', endAt: '' };
    return { startAt: toLocal(y, m, day, h1, 0), endAt: toLocal(y, m, day, h2, 0) };
  }

  function parseQty(text) {
    var m = text.match(/作业量(?:改为|改成|为)?([零一二三四五六七八九十百千万\d\.]+)吨?/);
    if (m) return parseCnInt(m[1]);
    m = text.match(/([零一二三四五六七八九十百千万\d\.]+)吨/);
    if (m) return parseCnInt(m[1]);
    return null;
  }

  function parseCode(text) {
    var m = text.match(/JJD\d{8,}/i);
    if (m) return m[0].toUpperCase();
    m = text.match(/单号([A-Za-z0-9\-]+)/);
    return m ? m[1] : '';
  }

  function pickUnique(hits) {
    if (!hits || !hits.length) return { status: 'miss', item: null, candidates: [] };
    var uniq = [];
    hits.forEach(function (h) {
      if (!uniq.some(function (x) { return x.id === h.id && x.name === h.name; })) uniq.push(h);
    });
    if (uniq.length === 1) return { status: 'hit', item: uniq[0], candidates: uniq };
    return { status: 'multi', item: null, candidates: uniq };
  }

  function parseUtterance(raw) {
    var demo = D();
    var text = normalize(raw);
    var result = {
      raw: raw,
      fields: {},
      highlights: [],
      pending: [],
      candidates: {}
    };

    var code = parseCode(text);
    if (code) { result.fields.code = code; result.highlights.push('code'); }

    var customer = pickUnique(findLoose(demo.CUSTOMERS, text, { 武钢: '武钢物流', 长江航运: '长江航运', 鄂州: '鄂州港务', 华中能源: '华中能源' }));
    if (customer.status === 'hit') {
      result.fields.customerId = customer.item.id;
      result.fields.customerName = customer.item.name;
      result.highlights.push('customer');
    } else if (customer.status === 'multi') {
      result.pending.push('customer');
      result.candidates.customer = customer.candidates;
    }

    var contracts = customer.status === 'hit' ? demo.contractsOf(customer.item.id) : demo.CONTRACTS;
    var contractHits = [];
    contracts.forEach(function (c) {
      var compact = c.name.replace(/\s+/g, '');
      if (text.indexOf(compact) >= 0 || text.indexOf(c.id.toUpperCase()) >= 0) contractHits.push(c);
      else {
        var tail = compact.replace(/^HT-\d{4}-[A-Z]+-\d+/, '');
        if (tail && tail.length >= 2 && text.indexOf(tail) >= 0) contractHits.push(c);
      }
    });
    var contract = pickUnique(contractHits);
    if (contract.status === 'hit') {
      if (customer.status !== 'hit') {
        var owner = demo.CUSTOMERS.filter(function (c) { return c.id === contract.item.customerId; })[0];
        if (owner) {
          result.fields.customerId = owner.id;
          result.fields.customerName = owner.name;
          if (result.highlights.indexOf('customer') < 0) result.highlights.push('customer');
        }
      }
      result.fields.contractId = contract.item.id;
      result.fields.contractName = contract.item.name;
      result.highlights.push('contract');
    } else if (contract.status === 'multi') {
      result.pending.push('contract');
      result.candidates.contract = contract.candidates;
    }

    var ship = pickUnique(findLoose(demo.SHIPS, text));
    if (ship.status === 'hit') {
      result.fields.shipId = ship.item.id;
      result.fields.shipName = ship.item.name;
      result.highlights.push('ship');
    } else if (ship.status === 'multi') {
      result.pending.push('ship');
      result.candidates.ship = ship.candidates;
    }

    var berthHits = [];
    demo.BERTHS.forEach(function (b) {
      var n = b.name.replace(/\s+/g, '');
      var num = n.replace('#泊位', '');
      if (text.indexOf(n) >= 0 || text.indexOf(num + '#泊位') >= 0 || text.indexOf(num + '泊位') >= 0) berthHits.push(b);
    });
    var berth = pickUnique(berthHits);
    if (berth.status === 'hit') {
      result.fields.berthId = berth.item.id;
      result.fields.berthName = berth.item.name;
      result.highlights.push('berth');
    } else if (berth.status === 'multi') {
      result.pending.push('berth');
      result.candidates.berth = berth.candidates;
    }

    var classHits = [];
    demo.cargoClasses().forEach(function (c) {
      if (text.indexOf(c.name) >= 0) classHits.push(c);
    });
    var cargoClass = pickUnique(classHits);
    var cargos = [];
    demo.cargoClasses().forEach(function (cls) {
      demo.cargosOf(cls.id).forEach(function (g) {
        cargos.push({ id: g.id, name: g.name, cargoClass: cls.id });
      });
    });
    var cargoHits = [];
    cargos.forEach(function (g) {
      if (text.indexOf(g.name) >= 0) cargoHits.push(g);
    });
    if (cargoClass.status === 'hit') {
      result.fields.cargoClass = cargoClass.item.id;
      result.highlights.push('cargoClass');
      cargoHits = cargoHits.filter(function (g) { return g.cargoClass === cargoClass.item.id; });
    } else if (cargoHits.length === 1) {
      result.fields.cargoClass = cargoHits[0].cargoClass;
      result.highlights.push('cargoClass');
    }
    var cargo = pickUnique(cargoHits);
    if (cargo.status === 'hit') {
      result.fields.cargoName = cargo.item.name;
      if (!result.fields.cargoClass) result.fields.cargoClass = cargo.item.cargoClass;
      result.highlights.push('cargo');
    } else if (cargo.status === 'multi') {
      result.pending.push('cargo');
      result.candidates.cargo = cargo.candidates;
    }

    var loadType = parseLoadType(text);
    if (loadType) {
      result.fields.loadType = loadType;
      result.highlights.push('loadType');
    }

    var period = parsePeriod(text);
    if (period.startAt) { result.fields.startAt = period.startAt; result.highlights.push('startAt'); }
    if (period.endAt) { result.fields.endAt = period.endAt; result.highlights.push('endAt'); }

    var qty = parseQty(text);
    if (qty != null) {
      result.fields.qty = qty;
      result.highlights.push('qty');
    }

    return result;
  }

  global.ShipHandoverVoice = {
    DEMO_CREATE: '客户武钢物流有限公司，合同煤炭中转，船舶长航货001，5号泊位，货类散货，货种氧化钙，卸船，今天八点到十八点，作业量三千二百吨',
    DEMO_EDIT_QTY: '作业量改为三千五百吨',
    parseUtterance: parseUtterance
  };
})(window);
