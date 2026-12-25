const { Router } = require('express');

function healthRoutes(prisma) {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'connected' });
    } catch (err) {
      console.error('Health check failed:', err.message);
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  return router;
}

module.exports = healthRoutes;
