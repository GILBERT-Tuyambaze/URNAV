/**
 * URNAV Backend — src/app.js
 * ============================================================
 * Express application factory.
 * Registers all global middleware (security, CORS, logging,
 * rate-limiting) and mounts every route group.
 *
 * Separating the app from server.js lets jest import the app
 * without actually binding to a port.
 * ============================================================
 */

'use strict';

const express     = require('express');
const helmet      = require('helmet');
const cors        = require('cors');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');

const logger         = require('./utils/logger');
const errorHandler   = require('./middleware/errorHandler');
const notFound       = require('./middleware/notFound');

// ── Route groups ─────────────────────────────────────────────
const roomRoutes         = require('./routes/rooms');
const buildingRoutes     = require('./routes/buildings');
const fingerprintRoutes  = require('./routes/fingerprints');
const navigationRoutes   = require('./routes/navigation');
const surveyRoutes       = require('./routes/survey');
const mapRoutes          = require('./routes/maps');
const healthRoutes       = require('./routes/health');

const app = express();

// ── Security & parsing ───────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: '*' })); // tighten in production
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── HTTP request logging ─────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// ── Rate limiting ────────────────────────────────────────────
const limiter = rateLimit({
  windowMs : Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  max      : Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please try again later.' },
});
app.use('/api/', limiter);

// ── Routes ───────────────────────────────────────────────────
app.use('/api/v1/health',        healthRoutes);
app.use('/api/v1/rooms',         roomRoutes);
app.use('/api/v1/buildings',     buildingRoutes);
app.use('/api/v1/fingerprints',  fingerprintRoutes);
app.use('/api/v1/navigation',    navigationRoutes);
app.use('/api/v1/survey',        surveyRoutes);
app.use('/api/v1/maps',          mapRoutes);

// ── 404 + global error handler ───────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
