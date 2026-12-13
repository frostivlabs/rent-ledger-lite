/* Frostiv Rent Ledger core. Pure functions, no dependencies. Dates are ISO strings (YYYY-MM-DD). */
(function (root) {
  'use strict';
  var CATEGORIES = ['Mortgage interest', 'Property tax', 'Insurance', 'Repairs', 'Utilities', 'Management fees', 'Supplies', 'Advertising', 'Legal and professional', 'Other'];
  var seq = 0;
  function uid() { seq++; return 'r' + Date.now().toString(36) + seq + Math.random().toString(36).slice(2, 6); }
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function r2(v) { return Math.round(v * 100) / 100; }

  function parse(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function dayNum(s) { var p = parse(s); return p ? Math.floor(Date.UTC(p.y, p.m - 1, p.d) / 86400000) : null; }
  function daysBetween(a, b) { var x = dayNum(a), y = dayNum(b); return x == null || y == null ? null : y - x; }

  // Rent due dates for a lease up to and including `today`. Due day is clamped to 1..28 so every month has one.
  function dueDates(lease, today) {
    var st = parse(lease.start), td = parse(today);
    if (!st || !td) return [];
    var dd = Math.min(28, Math.max(1, Math.floor(num(lease.dueDay)) || 1));
    var out = [], y = st.y, m = st.m, end = lease.end && parse(lease.end) ? lease.end : null;
    while (y < td.y || (y === td.y && m <= td.m)) {
      var date = iso(y, m, dd);
      // a due date counts if it is on or after the lease start, on or before today, and on or before the lease end
      if (date >= lease.start && date <= today && (!end || date <= end)) out.push(date);
      m++; if (m > 12) { m = 1; y++; }
    }
    return out;
  }

  function paidTotal(payments, leaseId, upTo) {
    return r2(payments.filter(function (p) { return p.leaseId === leaseId && (!upTo || p.date <= upTo); })
      .reduce(function (s, p) { return s + num(p.amount); }, 0));
  }

  // Balance owed on a lease today: rent charged so far minus everything paid. Positive = behind, negative = credit.
  function balance(lease, payments, today) {
    var charges = dueDates(lease, today).length * num(lease.rent);
    var paid = paidTotal(payments, lease.id, today);
    return r2(charges - paid);
  }

  function lastPayment(payments, leaseId) {
    var best = null;
    payments.forEach(function (p) { if (p.leaseId === leaseId && (!best || p.date > best.date)) best = p; });
    return best;
  }

  // Leases that owe money today, largest balance first.
  function behind(state, today) {
    return state.leases.map(function (l) { return { lease: l, owed: balance(l, state.payments, today), last: lastPayment(state.payments, l.id) }; })
      .filter(function (x) { return x.owed > 0.004 && (!x.lease.end || x.lease.end >= x.lease.start); })
      .sort(function (a, b) { return b.owed - a.owed; });
  }

  // Rent received vs rent expected for one calendar month (YYYY-MM).
  function monthSummary(state, ym, today) {
    var expected = 0;
    state.leases.forEach(function (l) {
      dueDates(l, today).forEach(function (d) { if (d.slice(0, 7) === ym) expected += num(l.rent); });
    });
    var received = state.payments.filter(function (p) { return String(p.date).slice(0, 7) === ym; }).reduce(function (s, p) { return s + num(p.amount); }, 0);
    return { expected: r2(expected), received: r2(received) };
  }

  // Year report: income, expenses by category, net, and per-property totals.
  function yearReport(state, year) {
    var y = String(year);
    var income = r2(state.payments.filter(function (p) { return String(p.date).slice(0, 4) === y; }).reduce(function (s, p) { return s + num(p.amount); }, 0));
    var byCat = {}; CATEGORIES.forEach(function (c) { byCat[c] = 0; });
    var expTotal = 0;
    state.expenses.forEach(function (e) {
      if (String(e.date).slice(0, 4) !== y) return;
      var c = CATEGORIES.indexOf(e.category) === -1 ? 'Other' : e.category;
      byCat[c] += num(e.amount); expTotal += num(e.amount);
    });
    Object.keys(byCat).forEach(function (c) { byCat[c] = r2(byCat[c]); });
    var props = {};
    function p(n) { n = n || 'General'; if (!props[n]) props[n] = { income: 0, expenses: 0 }; return props[n]; }
    state.payments.forEach(function (pay) {
      if (String(pay.date).slice(0, 4) !== y) return;
      var l = state.leases.filter(function (x) { return x.id === pay.leaseId; })[0];
      p(l ? l.property : 'General').income += num(pay.amount);
    });
    state.expenses.forEach(function (e) { if (String(e.date).slice(0, 4) === y) p(e.property).expenses += num(e.amount); });
    Object.keys(props).forEach(function (k) { props[k].income = r2(props[k].income); props[k].expenses = r2(props[k].expenses); props[k].net = r2(props[k].income - props[k].expenses); });
    return { year: y, income: income, expenses: r2(expTotal), net: r2(income - expTotal), byCategory: byCat, byProperty: props };
  }

  function csvEscape(v) { var t = String(v == null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
  function table(rows) { return rows.map(function (r) { return r.map(csvEscape).join(','); }).join('\n') + '\n'; }
  function paymentsCSV(state) {
    var rows = [['date', 'property', 'unit', 'tenant', 'amount', 'method', 'note']];
    state.payments.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (p) {
      var l = state.leases.filter(function (x) { return x.id === p.leaseId; })[0] || {};
      rows.push([p.date, l.property, l.unit, l.tenant, p.amount, p.method, p.note]);
    });
    return table(rows);
  }
  function expensesCSV(state) {
    var rows = [['date', 'property', 'category', 'vendor', 'amount', 'note']];
    state.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) { rows.push([e.date, e.property, e.category, e.vendor, e.amount, e.note]); });
    return table(rows);
  }
  function yearCSV(rep) {
    var rows = [['Tax year ' + rep.year, 'Amount'], ['Rent received', rep.income]];
    Object.keys(rep.byCategory).forEach(function (c) { rows.push([c, rep.byCategory[c]]); });
    rows.push(['Total expenses', rep.expenses], ['Net', rep.net]);
    return table(rows);
  }

  var api = { CATEGORIES: CATEGORIES, uid: uid, dayNum: dayNum, daysBetween: daysBetween, dueDates: dueDates, balance: balance, paidTotal: paidTotal,
    lastPayment: lastPayment, behind: behind, monthSummary: monthSummary, yearReport: yearReport, paymentsCSV: paymentsCSV, expensesCSV: expensesCSV, yearCSV: yearCSV, r2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RL = api;
})(typeof window !== 'undefined' ? window : this);
