const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'Route not found'));
}

// Express recognises error handlers by their four arguments.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: { message: status >= 500 ? 'Internal server error' : err.message },
  });
}

module.exports = { notFound, errorHandler };
