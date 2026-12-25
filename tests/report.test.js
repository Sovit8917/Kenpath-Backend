const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const periods = require('../src/utils/reportPeriod');
const { summarize } = require('../src/services/report.service');

test('period boundaries, including year change and leap year', () => {
  assert.deepEqual(periods.monthToDate('2026-03-15'), { from: '2026-03-01', to: '2026-03-15' });
  assert.deepEqual(periods.previousMonth('2026-01-10'), { from: '2025-12-01', to: '2025-12-31' });
  assert.deepEqual(periods.previousMonth('2028-03-31'), { from: '2028-02-01', to: '2028-02-29' });
});

test('summary figures', () => {
  const values = (...list) => list.map((value) => ({ value }));
  assert.deepEqual(summarize(values(100, 101, 101)), {
    highest: 101, lowest: 100, average: 100.7, count: 3,
  });
  assert.equal(summarize(values(100, 100, 100, 101)).average, 100.3);
  assert.deepEqual(summarize([]), { highest: null, lowest: null, average: null, count: 0 });
});

test('report endpoints filter by user and handle empty and invalid input', async () => {
  let where;
  const prisma = {
    glucoseReading: {
      findMany: async (args) => {
        where = args.where;
        return [];
      },
    },
  };
  const jwtSecret = 's'.repeat(32);
  const server = createApp({ prisma, corsOrigin: '*', jwtSecret }).listen(0);
  const get = (path, auth = true) =>
    fetch(`http://127.0.0.1:${server.address().port}/api/reports/${path}`, {
      headers: auth ? { Authorization: `Bearer ${jwt.sign({ sub: '7' }, jwtSecret)}` } : {},
    });
  try {
    const res = await get('month-to-date?date=2026-03-15');
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.summary.count, 0);
    assert.equal(body.message, 'No readings found for this period.');
    assert.equal(where.userId, 7);
    assert.equal(where.date.gte.toISOString().slice(0, 10), '2026-03-01');
    assert.equal((await get('daily')).status, 200);
    assert.equal((await get('daily?date=2999-01-01')).status, 400);
    assert.equal((await get('daily?date=bad')).status, 400);
    assert.equal((await get('daily', false)).status, 401);
  } finally {
    server.close();
  }
});
