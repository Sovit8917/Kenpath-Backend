const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');

// In-memory stand-in for the Prisma user model.
const users = [];
const prisma = {
  user: {
    create: async ({ data }) => {
      if (users.some((u) => u.email === data.email)) {
        throw Object.assign(new Error('duplicate'), { code: 'P2002' });
      }
      users.push({ id: users.length + 1, ...data });
      return users.at(-1);
    },
    findUnique: async ({ where }) =>
      users.find((u) => u.id === where.id || u.email === where.email) ?? null,
  },
};
const jwtSecret = 's'.repeat(32);
let server, base, token;

before(() => {
  server = createApp({ prisma, corsOrigin: 'http://localhost:5173', jwtSecret }).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/auth`;
});
after(() => server.close());

const post = (path, body) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const me = (t) => fetch(`${base}/me`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
const account = { name: 'Asha', email: ' Asha@Example.com ', password: 'password123' };

test('register hashes the password and never returns it', async () => {
  const res = await post('/register', account);
  const body = await res.json();
  token = body.token;
  assert.equal(res.status, 201);
  assert.deepEqual(body.user, { id: 1, name: 'Asha', email: 'asha@example.com' });
  assert.match(users[0].passwordHash, /^\$2b\$12\$/);
});

test('duplicate email is rejected', async () => {
  assert.equal((await post('/register', account)).status, 409);
});

test('invalid input is rejected', async () => {
  assert.equal((await post('/register', { ...account, password: 'short' })).status, 400);
  assert.equal((await post('/login', {})).status, 400);
});

test('login succeeds only with the right password', async () => {
  assert.equal((await post('/login', account)).status, 200);
  assert.equal((await post('/login', { ...account, password: 'wrongpass1' })).status, 401);
  assert.equal((await post('/login', { ...account, email: 'no@x.com' })).status, 401);
});

test('/me requires a valid, unexpired token', async () => {
  assert.equal((await me(token)).status, 200);
  assert.equal((await me()).status, 401);
  assert.equal((await me(`${token}x`)).status, 401);
  const expired = jwt.sign({ sub: '1', exp: 1 }, jwtSecret);
  assert.equal((await me(expired)).status, 401);
});
