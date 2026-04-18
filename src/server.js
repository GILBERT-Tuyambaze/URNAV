/**
 * URNAV Backend — src/server.js
 * ============================================================
 * Entry point. Creates the Express app, registers all global
 * middleware, mounts route groups, and starts listening.
 *
 * The server auto-detects DEMO_MODE from the environment and
 * logs which data source is active on startup.
 * ============================================================
 */

'use strict';

require('dotenv').config();

const app    = require('./app');
const logger = require('./utils/logger');

const PORT      = process.env.PORT || 3000;
const DEMO_MODE = process.env.DEMO_MODE === 'true';

// ── Start listening ─────────────────────────────────────────
const server = app.listen(PORT, () => {
  logger.info('═══════════════════════════════════════════════');
  logger.info(' URNAV Backend API is running');
  logger.info(`  Port       : ${PORT}`);
  logger.info(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`  Data source: ${DEMO_MODE ? '🟡 DEMO (seed data)' : '🟢 LIVE (Firebase)'}`);
  logger.info('═══════════════════════════════════════════════');
});

// ── Graceful shutdown ────────────────────────────────────────
process.on('SIGTERM', () => {
  logger.info('SIGTERM received — shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason);
});

module.exports = server; // exported for supertest in tests
