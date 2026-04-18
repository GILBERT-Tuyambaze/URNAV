/**
 * URNAV Backend — src/utils/logger.js
 * ============================================================
 * Centralised Winston logger.
 * Console output in development; structured JSON in production.
 * LOG_LEVEL env controls verbosity (default: 'info').
 * ============================================================
 */

'use strict';

const { createLogger, format, transports } = require('winston');

const { combine, timestamp, printf, colorize, errors, json } = format;

const isDev = process.env.NODE_ENV !== 'production';

// Human-readable format for development terminals
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack }) =>
    stack
      ? `${ts} ${level}: ${message}\n${stack}`
      : `${ts} ${level}: ${message}`,
  ),
);

// Structured JSON format for production log aggregators
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json(),
);

const logger = createLogger({
  level      : process.env.LOG_LEVEL || 'info',
  format     : isDev ? devFormat : prodFormat,
  transports : [new transports.Console()],
});

module.exports = logger;
