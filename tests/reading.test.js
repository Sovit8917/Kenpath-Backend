const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const { todayIn } = require('../src/utils/date');

// In-memory stand-in for the Prisma reading model.
let rows = [];
let nextId = 1;
const matches = (row, where) =>
  Object.entries(where).every(([k, v]) => {
    if (v instanceof Date) return row[k].getTime() === v.getTime();
    return v?.not !== undefined ? row[k] !== v.not : row[k] === v;
  });
const find = (where) => rows.filter((r) => matches(r, where));
const prisma = {
  glucoseReading: {
    findMany: async ({ where }) => find(where),
    findFirst: async ({ where }) => find(where)[0] ?? null,
    count: async ({ where }) => find(where).length,
    create: async ({ data }) => {
      const row = { id: nextId++, ...data };
      rows.push(row);
      return row;
    },
    update: async ({ where, data }) => Object.assign(find(where)[0], data),
    deleteMany: async ({ where }) => {
      const before = rows.length;
      rows = rows.filter((r) => !matches(r, where));
      return { count: before - rows.length };
    },
  },
};

const jwtSecret = 's'.repeat(32);
let server, base;
before(() => {
  server = createApp({ prisma, corsOrigin: '*', jwtSecret }).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/readings`;
});
after(() => server.close());

async function call(method, path = '', body, userId = 1) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt.sign({ sub: String(userId) }, jwtSecret)}`,
    },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? {} : await res.json();
  return { status: res.status, message: data.error?.message, ...data };
}
const reading = { date: '2026-01-10', slot: 'AFTER_LUNCH', value: 120 };

test('validation messages', async () => {
  const cases = [
    [{ value: undefined }, 'Please enter a glucose value.'],
    [{ value: '' }, 'Please enter a glucose value.'],
    [{ value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 100.5 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ date: '2999-01-01' }, 'Date cannot be in the future.'],
    [{ date: '2026-02-30' }, 'Please enter a valid date.'],
  ];
  for (const [change, message] of cases) {
    const res = await call('POST', '', { ...reading, ...change });
    assert.equal(res.status, 400);
    assert.equal(res.message, message);
  }
});

test('one per slot and four per day', async () => {
  assert.equal((await call('POST', '', reading)).status, 201);
  assert.equal(
    (await call('POST', '', reading)).message,
    'You already have an After lunch reading for this date.'
  );
  for (const slot of ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_DINNER']) {
    assert.equal((await call('POST', '', { ...reading, slot })).status, 201);
  }
  const duplicateWhenFull = await call('POST', '', reading);
  assert.equal(duplicateWhenFull.status, 409);
  assert.equal(duplicateWhenFull.message, 'You already have an After lunch reading for this date.');
});

test('a reading can be edited without clashing with itself', async () => {
  const res = await call('PUT', '/1', { ...reading, value: 150 });
  assert.equal(res.reading.value, 150);
  assert.equal((await call('PUT', '/1', { ...reading, slot: 'AFTER_DINNER' })).status, 409);
});

test('users cannot see, edit or delete each other’s readings', async () => {
  assert.deepEqual((await call('GET', '', undefined, 2)).readings, []);
  assert.equal((await call('PUT', '/1', reading, 2)).status, 404);
  assert.equal((await call('DELETE', '/1', undefined, 2)).status, 404);
});

test('owner can delete', async () => {
  assert.equal((await call('DELETE', '/1')).status, 204);
  assert.equal((await call('GET', '?date=2026-01-10')).readings.length, 3);
});

test('today follows India time', () => {
  assert.equal(todayIn('Asia/Kolkata', new Date('2026-12-31T19:00:00Z')), '2027-01-01');
});
