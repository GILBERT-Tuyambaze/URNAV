/**
 * URNAV Backend — src/middleware/notFound.js
 * Catch-all for unmatched routes. Passes a 404 error to the
 * global error handler.
 */
'use strict';

function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
}

module.exports = notFound;
