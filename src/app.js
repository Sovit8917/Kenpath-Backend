const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/auth.routes');
const readingRoutes = require('./routes/reading.routes');
const reportRoutes = require('./routes/report.routes');
const healthRoutes = require('./routes/health.routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Dependencies are passed in so tests can run without a real database.
function createApp({ prisma, corsOrigin, jwtSecret, jwtExpiresIn = '1d', timeZone = 'Asia/Kolkata' }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/health', healthRoutes(prisma));
  app.use('/api/auth', authRoutes({ prisma, jwtSecret, jwtExpiresIn }));
  app.use('/api/readings', readingRoutes({ prisma, jwtSecret, timeZone }));

  app.use('/api/reports', reportRoutes({ prisma, jwtSecret, timeZone }));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
