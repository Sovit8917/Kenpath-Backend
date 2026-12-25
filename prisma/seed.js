require('dotenv/config');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');
const { todayIn } = require('../src/utils/date');
const { toDate } = require('../src/utils/readingMapper');

const SALT_ROUNDS = 12;

const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@sweety.app',
  password: 'Password123!',
};

function shiftDays(dateStr, days) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function buildSampleReadings(userId, timeZone = process.env.APP_TIME_ZONE || 'Asia/Kolkata') {
  const today = todayIn(timeZone);
  const schedule = [
    {
      offsetDays: 0,
      entries: [
        { slot: 'MORNING_FASTING', value: 94 },
        { slot: 'AFTER_BREAKFAST', value: 136 },
        { slot: 'AFTER_LUNCH', value: 128 },
      ],
    },
    {
      offsetDays: -1,
      entries: [
        { slot: 'MORNING_FASTING', value: 91 },
        { slot: 'AFTER_BREAKFAST', value: 142 },
        { slot: 'AFTER_LUNCH', value: 131 },
        { slot: 'AFTER_DINNER', value: 139 },
      ],
    },
    {
      offsetDays: -3,
      entries: [
        { slot: 'MORNING_FASTING', value: 88 },
        { slot: 'AFTER_LUNCH', value: 122 },
        { slot: 'AFTER_DINNER', value: 134 },
      ],
    },
    {
      offsetDays: -7,
      entries: [
        { slot: 'MORNING_FASTING', value: 96 },
        { slot: 'AFTER_BREAKFAST', value: 148 },
        { slot: 'AFTER_DINNER', value: 141 },
      ],
    },
    {
      offsetDays: -35,
      entries: [
        { slot: 'MORNING_FASTING', value: 99 },
        { slot: 'AFTER_BREAKFAST', value: 152 },
        { slot: 'AFTER_LUNCH', value: 137 },
        { slot: 'AFTER_DINNER', value: 144 },
      ],
    },
    {
      offsetDays: -38,
      entries: [
        { slot: 'MORNING_FASTING', value: 93 },
        { slot: 'AFTER_DINNER', value: 129 },
      ],
    },
  ];

  return schedule.flatMap(({ offsetDays, entries }) => {
    const date = toDate(shiftDays(today, offsetDays));
    return entries.map(({ slot, value }) => ({ userId, date, slot, value }));
  });
}

async function seed(prisma) {
  const passwordHash = await bcrypt.hash(DEMO_USER.password, SALT_ROUNDS);
  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { name: DEMO_USER.name, passwordHash },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash,
    },
  });

  const readings = buildSampleReadings(user.id);
  const { count } = await prisma.glucoseReading.createMany({
    data: readings,
    skipDuplicates: true,
  });

  return { user, insertedReadings: count, totalSampleReadings: readings.length };
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const result = await seed(prisma);
    console.log(
      `Seeded user ${result.user.email} (password: ${DEMO_USER.password}) with ${result.insertedReadings} new readings (${result.totalSampleReadings} total sample readings).`
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  });
}

module.exports = { DEMO_USER, buildSampleReadings, seed };
