const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { ApiError } = require('../utils/ApiError');

function signToken(userId) {
  return jwt.sign({ userId: userId.toString() }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

/**
 * JWT auth middleware. Expects `Authorization: Bearer <token>`.
 * Attaches `req.userId` on success.
 */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Authorization header missing or malformed'));
  }
  if (!config.jwtSecret) {
    return next(new ApiError(500, 'Authentication is not configured'));
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired token'));
  }
}

/** Runs short-circuiting param/body validation chains and forwards a 400. */
function validate(validations) {
  return async (req, res, next) => {
    await Promise.all(validations.map((v) => v.run(req)));
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const message = errors.array().map((e) => e.msg).join(', ');
      return next(new ApiError(400, message));
    }
    next();
  };
}

module.exports = { authMiddleware, signToken, validate };
