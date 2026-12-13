const test = require('node:test');
const assert = require('node:assert/strict');
const RL = require('../src/core.cjs');

const lease = (o) => Object.assign({ id: 'a', property: '12 Oak St', unit: 'A', tenant: 'Sam', rent: 1000, dueDay: 1, start: '2026-09-01', end: '' }, o);

test('dueDates charges one date per month from lease start up to today', () => {
  assert.deepEqual(RL.dueDates(lease(), '2026-11-15'), ['2026-09-01', '2026-10-01', '2026-11-01']);
});

test('dueDates skips the first month when the due day is before the start date', () => {
  assert.deepEqual(RL.dueDates(lease({ start: '2026-09-10', dueDay: 5 }), '2026-11-04'), ['2026-10-05']);
});

test('dueDates clamps the due day to 28 and stops at the lease end', () => {
  const d = RL.dueDates(lease({ dueDay: 31, end: '2026-10-30' }), '2026-12-31');
  assert.deepEqual(d, ['2026-09-28', '2026-10-28']);
});

test('dueDates rolls over the year end', () => {
  assert.deepEqual(RL.dueDates(lease({ start: '2026-12-01' }), '2027-01-02'), ['2026-12-01', '2027-01-01']);
});

test('balance is rent charged minus payments, negative means credit', () => {
  const pays = [{ leaseId: 'a', date: '2026-09-01', amount: 1000 }, { leaseId: 'a', date: '2026-10-03', amount: 500 }, { leaseId: 'b', date: '2026-10-03', amount: 999 }];
  assert.equal(RL.balance(lease(), pays, '2026-10-15'), 500);
  assert.equal(RL.balance(lease(), pays.concat([{ leaseId: 'a', date: '2026-10-04', amount: 700 }]), '2026-10-15'), -200);
});

test('behind lists only tenants who owe, largest first', () => {
  const state = { leases: [lease(), lease({ id: 'b', tenant: 'Jo', rent: 500 }), lease({ id: 'c', tenant: 'Ana', rent: 300 })],
    payments: [{ leaseId: 'c', date: '2026-09-01', amount: 300 }], expenses: [] };
  assert.deepEqual(RL.behind(state, '2026-09-02').map((x) => x.lease.tenant), ['Sam', 'Jo']);
});

test('monthSummary compares expected and received rent for a month', () => {
  const state = { leases: [lease()], payments: [{ leaseId: 'a', date: '2026-10-02', amount: 600 }], expenses: [] };
  assert.deepEqual(RL.monthSummary(state, '2026-10', '2026-10-20'), { expected: 1000, received: 600 });
});

test('yearReport totals income, expenses by category, net and per property', () => {
  const state = { leases: [lease()],
    payments: [{ leaseId: 'a', date: '2026-09-01', amount: 1000 }, { leaseId: 'a', date: '2025-12-01', amount: 1000 }],
    expenses: [{ date: '2026-09-10', property: '12 Oak St', category: 'Repairs', amount: 120.5 }, { date: '2026-09-11', property: '12 Oak St', category: 'Insurance', amount: 80 }] };
  const r = RL.yearReport(state, 2026);
  assert.equal(r.income, 1000);
  assert.equal(r.expenses, 200.5);
  assert.equal(r.net, 799.5);
  assert.equal(r.byCategory.Repairs, 120.5);
  assert.deepEqual(r.byProperty['12 Oak St'], { income: 1000, expenses: 200.5, net: 799.5 });
});

test('CSV export escapes commas and quotes', () => {
  const state = { leases: [lease()], payments: [{ leaseId: 'a', date: '2026-09-01', amount: 1000, method: 'Check', note: 'late, "sorry"' }], expenses: [] };
  assert.equal(RL.paymentsCSV(state).split('\n')[1], '2026-09-01,12 Oak St,A,Sam,1000,Check,"late, ""sorry"""');
});
