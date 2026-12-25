const { test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { DEMO_USER, seed } = require('../prisma/seed');

test('seed creates a demo user with hashed password and sample readings across multiple dates', async () => {
  const users = [];
  const readings = [];
  let nextUserId = 1;

  const prisma = {
    user: {
      upsert: async ({ where, update, create }) => {
        let user = users.find((u) => u.email === where.email);
        if (user) {
          Object.assign(user, update);
        } else {
          user = { id: nextUserId++, ...create };
          users.push(user);
        }
        return user;
      },
    },
    glucoseReading: {
      createMany: async ({ data, skipDuplicates }) => {
        let inserted = 0;
        for (const item of data) {
          const exists = readings.some(
            (r) =>
              r.userId === item.userId &&
              r.date.getTime() === item.date.getTime() &&
              r.slot === item.slot
          );
          if (exists && skipDuplicates) continue;
          readings.push(item);
          inserted += 1;
        }
        return { count: inserted };
      },
    },
  };

  const first = await seed(prisma);
  assert.equal(users.length, 1);
  assert.equal(first.user.email, DEMO_USER.email);
  assert.notEqual(first.user.passwordHash, DEMO_USER.password);
  assert.equal(await bcrypt.compare(DEMO_USER.password, first.user.passwordHash), true);
  assert.ok(first.insertedReadings > 0);

  const uniqueDates = new Set(readings.map((r) => r.date.toISOString().slice(0, 10)));
  assert.ok(uniqueDates.size >= 2);
  for (const r of readings) {
    assert.ok(r.value >= 40 && r.value <= 600);
  }

  const second = await seed(prisma);
  assert.equal(users.length, 1);
  assert.equal(second.insertedReadings, 0);
});
