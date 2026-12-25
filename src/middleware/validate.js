const AppError = require('../utils/AppError');

// Replaces req.body with the parsed data, which also drops unknown fields.
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) throw new AppError(400, result.error.issues[0].message);
  req.body = result.data;
  next();
};

module.exports = validate;
