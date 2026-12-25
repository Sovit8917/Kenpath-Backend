const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Sets req.userId from the token. Data access must filter by this id only.
const requireAuth = (jwtSecret) => (req, res, next) => {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Please log in.');
  try {
    req.userId = Number(jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).sub);
  } catch {
    throw new AppError(401, 'Please log in again.');
  }
  next();
};

module.exports = requireAuth;
