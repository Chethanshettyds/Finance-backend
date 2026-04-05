const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Runs after express-validator chains.
 * Collects all errors and sends a 422 with structured messages.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return res.status(422).json({
      status: 'fail',
      message: 'Validation failed',
      errors: messages,
    });
  }
  next();
};

module.exports = validate;