const AppError = require('../utils/AppError');
const { date } = require('../validators/reading.validator');

function parseId(raw) {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || id < 1 || id > 2147483647) throw new AppError(404, 'Reading not found.');
  return id;
}

function createReadingController(service) {
  return {
    async list(req, res) {
      const { date: day } = req.query;
      if (day !== undefined && !date.safeParse(day).success) {
        throw new AppError(400, 'Please enter a valid date.');
      }
      res.json({ readings: await service.list(req.userId, day) });
    },
    async create(req, res) {
      res.status(201).json({ reading: await service.create(req.userId, req.body) });
    },
    async update(req, res) {
      const id = parseId(req.params.id);
      res.json({ reading: await service.update(req.userId, id, req.body) });
    },
    async remove(req, res) {
      await service.remove(req.userId, parseId(req.params.id));
      res.status(204).end();
    },
  };
}

module.exports = createReadingController;
