/**
 * Shared validation chains for endpoint creation / update.
 * Body-format validation here; SSRF / DNS validation lives in the
 * monitoring service and is (re)checked at check time, because a
 * hostname can resolve differently later (DNS rebinding).
 */
const { body } = require('express-validator');
const { validateUrlSyntax } = require('../utils/urlValidator');

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function bodyUrlIsSafeSyntax(value) {
  const result = validateUrlSyntax(value);
  if (!result.ok) throw new Error(result.reason);
  return true;
}

const createEndpointRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 200 }).withMessage('Name must be at most 200 characters'),
  body('url').trim().notEmpty().withMessage('URL is required').custom(bodyUrlIsSafeSyntax),
  body('method').optional({ values: 'falsy' }).trim().toUpperCase().isIn(METHODS).withMessage(`Method must be one of: ${METHODS.join(', ')}`),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
  body('expectedStatusCode').optional({ values: 'falsy' }).isInt({ min: 100, max: 599 }).withMessage('Expected status code must be between 100 and 599').toInt(),
];

const updateEndpointRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 200 }).withMessage('Name must be at most 200 characters'),
  body('url').optional().trim().notEmpty().withMessage('URL cannot be empty').custom(bodyUrlIsSafeSyntax),
  body('method').optional().trim().toUpperCase().isIn(METHODS).withMessage(`Method must be one of: ${METHODS.join(', ')}`),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
  body('expectedStatusCode').optional({ values: 'falsy' }).isInt({ min: 100, max: 599 }).withMessage('Expected status code must be between 100 and 599').toInt(),
];

module.exports = { createEndpointRules, updateEndpointRules, METHODS };
