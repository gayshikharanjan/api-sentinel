const mongoose = require('mongoose');
const config = require('../config/env');
const { ApiError } = require('../utils/ApiError');

/** Central error handler. Keeps a consistent JSON envelope. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      data: null,
      error: { message: err.message },
    });
  }

  // Mongoose validation errors -> 400
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ success: false, data: null, error: { message } });
  }

  // Duplicate key (11000) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      data: null,
      error: { message: `A record with this ${field} already exists` },
    });
  }

  // Invalid ObjectId -> 400
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      data: null,
      error: { message: `Invalid ${err.path}: ${err.value}` },
    });
  }

  const status = err.statusCode || err.status || 500;
  const message = status === 500 && config.nodeEnv === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  if (status >= 500) console.error(err);
  return res.status(status).json({
    success: false,
    data: null,
    error: { message },
  });
}

module.exports = errorHandler;
