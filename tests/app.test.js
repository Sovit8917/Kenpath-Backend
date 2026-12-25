const { test } = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('../src/app');

async function request(prisma, path, options) {
  const server = createApp({ prisma, corsOrigin: 'http://localhost:5173', jwtSecret: 's'.repeat(32) }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

const up = { $queryRaw: async () => ({}) };
const down = { $queryRaw: async () => { throw new Error('down'); } };

test('health reports a connected database', async () => {
  const res = await request(up, '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.database, 'connected');
});

test('health returns 503 when the database is down', async () => {
  assert.equal((await request(down, '/api/health')).status, 503);
});

test('unknown route returns 404', async () => {
  assert.equal((await request(up, '/nope')).status, 404);
});

test('malformed JSON returns 400', async () => {
  const res = await request(up, '/api/health', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  });
  assert.equal(res.status, 400);
});
