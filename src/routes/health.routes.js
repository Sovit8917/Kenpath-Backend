const { Router } = require('express');

function healthRoutes(pool) {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (err) {
      console.error('Health check failed:', err.message);
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  return router;
}

module.exports = healthRoutes;
