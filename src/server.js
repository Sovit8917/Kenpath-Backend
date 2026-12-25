const env = require('./config/env');
const { createPrisma } = require('./config/db');
const createApp = require('./app');

async function start() {
  const prisma = createPrisma(env.databaseUrl);
  await prisma.$connect(); // fail fast if the database is unreachable

  const app = createApp({
    prisma,
    corsOrigin: env.corsOrigin,
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn,
    timeZone: env.timeZone,
  });
  const server = app.listen(env.port, (err) => {
    if (err) throw err;
    console.log(`API listening on port ${env.port}`);
  });

  const shutdown = () => server.close(() => prisma.$disconnect().then(() => process.exit(0)));
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Startup failed:', err.message || err.code);
  process.exit(1);
});
