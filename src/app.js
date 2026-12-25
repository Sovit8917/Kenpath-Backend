const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const healthRoutes = require('./routes/health.routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Dependencies are passed in so tests can run without a real database.
function createApp({ prisma, corsOrigin }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/health', healthRoutes(prisma));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
