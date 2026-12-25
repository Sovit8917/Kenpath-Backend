const { Router } = require('express');
const requireAuth = require('../middleware/requireAuth');
const periods = require('../utils/reportPeriod');
const { todayIn } = require('../utils/date');
const { createReportService } = require('../services/report.service');
const { date } = require('../validators/reading.validator');
const AppError = require('../utils/AppError');

function reportRoutes({ prisma, jwtSecret, timeZone }) {
  const router = Router();
  const service = createReportService(prisma);

  // ?date= is optional and defaults to today.
  const report = (period) => async (req, res) => {
    const today = todayIn(timeZone);
    const { date: day = today } = req.query;
    if (!date.safeParse(day).success) throw new AppError(400, 'Please enter a valid date.');
    if (day > today) throw new AppError(400, 'Date cannot be in the future.');
    res.json(await service.build(req.userId, period(day)));
  };

  router.use(requireAuth(jwtSecret));
  router.get('/daily', report(periods.daily));
  router.get('/month-to-date', report(periods.monthToDate));
  router.get('/previous-month', report(periods.previousMonth));
  return router;
}

module.exports = reportRoutes;
