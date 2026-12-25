const { toDate, toResponse } = require('../utils/readingMapper');

function summarize(readings) {
  const values = readings.map((r) => r.value);
  if (!values.length) return { highest: null, lowest: null, average: null, count: 0 };
  const sum = values.reduce((total, v) => total + v, 0);
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum * 10) / values.length) / 10, // one decimal
    count: values.length,
  };
}

function createReportService(prisma) {
  return {
    async build(userId, { from, to }) {
      const rows = await prisma.glucoseReading.findMany({
        where: { userId, date: { gte: toDate(from), lte: toDate(to) } },
        orderBy: [{ date: 'asc' }, { slot: 'asc' }],
      });
      const readings = rows.map(toResponse);
      return {
        from,
        to,
        summary: summarize(readings),
        readings,
        ...(!readings.length && { message: 'No readings found for this period.' }),
      };
    },
  };
}

module.exports = { createReportService, summarize };
