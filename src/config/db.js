const { Pool } = require('pg');

function createPool(connectionString) {
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  // An idle client error must not crash the process.
  pool.on('error', (err) => console.error('Database pool error:', err.message));
  return pool;
}

module.exports = { createPool };
