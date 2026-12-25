const env = require('./config/env');
const { createPool } = require('./config/db');
const createApp = require('./app');

async function start() {
  const pool = createPool(env.databaseUrl);
  await pool.query('SELECT 1'); // fail fast if the database is unreachable

  const app = createApp({ pool, corsOrigin: env.corsOrigin });
  const server = app.listen(env.port, (err) => {
    if (err) throw err;
    console.log(`API listening on port ${env.port}`);
  });

  const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Startup failed:', err.message || err.code);
  process.exit(1);
});
