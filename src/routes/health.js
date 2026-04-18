/**
 * URNAV Backend — src/routes/health.js
 * Base path: /api/v1/health
 *
 * GET  /live   — liveness probe  (is the process alive?)
 * GET  /ready  — readiness probe (is the app ready to serve?)
 */
'use strict';

const router = require('express').Router();
const ctrl   = require('../controllers/healthController');

router.get('/live',  ctrl.liveness);
router.get('/ready', ctrl.readiness);

// Also respond to bare /health
router.get('/', ctrl.readiness);

module.exports = router;
