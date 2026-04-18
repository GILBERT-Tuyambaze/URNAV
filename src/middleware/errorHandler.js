/**
 * URNAV Backend — src/middleware/errorHandler.js
 * ============================================================
 * Express global error-handling middleware (4 arguments).
 * Must be registered LAST in app.js — after all routes.
 *
 * Normalises every thrown error into a consistent JSON shape:
 *   { error: string, code?: string, details?: any }
 *
 * Logs 5xx errors as ERROR level; 4xx as WARN.
 * Never leaks stack traces to the client in production.
 * ============================================================
 */

'use strict';

const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // -- Determine HTTP status code --------------------------------
  let status = err.status || err.statusCode || 500;

  // express-validator ValidationError arrays
  if (err.type === 'validation') status = 422;

  // Firebase "not found" errors
  if (err.code === 5 || err.code === 'NOT_FOUND') status = 404;

  // -- Build client-safe response --------------------------------
  const body = {
    error: status >= 500 ? 'Internal server error' : err.message || 'Unknown error',
  };

  if (err.code)    body.code    = String(err.code);
  if (err.details) body.details = err.details; // validation error array etc.

  // -- Logging ---------------------------------------------------
  if (status >= 500) {
    logger.error(`[${req.method}] ${req.path} — ${status}: ${err.message}`, { stack: err.stack });
  } else {
    logger.warn(`[${req.method}] ${req.path} — ${status}: ${err.message}`);
  }

  res.status(status).json(body);
}

module.exports = errorHandler;
