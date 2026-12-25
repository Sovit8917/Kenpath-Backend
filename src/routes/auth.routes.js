const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const createAuthService = require('../services/auth.service');
const createAuthController = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/requireAuth');
const { registerSchema, loginSchema } = require('../validators/auth.validator');

function authRoutes(deps) {
  const router = Router();
  const controller = createAuthController(createAuthService(deps));
  // Slows down password guessing.
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { error: { message: 'Too many attempts. Please try again later.' } },
  });

  router.post('/register', limiter, validate(registerSchema), controller.register);
  router.post('/login', limiter, validate(loginSchema), controller.login);
  router.get('/me', requireAuth(deps.jwtSecret), controller.me);
  return router;
}

module.exports = authRoutes;
