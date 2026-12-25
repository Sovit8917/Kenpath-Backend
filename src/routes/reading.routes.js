const { Router } = require('express');
const createReadingService = require('../services/reading.service');
const createReadingController = require('../controllers/reading.controller');
const requireAuth = require('../middleware/requireAuth');
const validate = require('../middleware/validate');
const { createReadingSchema } = require('../validators/reading.validator');

function readingRoutes({ prisma, jwtSecret, timeZone }) {
  const router = Router();
  const controller = createReadingController(createReadingService(prisma));
  const body = validate(createReadingSchema(timeZone));

  router.use(requireAuth(jwtSecret));
  router.get('/', controller.list);
  router.post('/', body, controller.create);
  router.put('/:id', body, controller.update);
  router.delete('/:id', controller.remove);
  return router;
}

module.exports = readingRoutes;
