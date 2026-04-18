/**
 * URNAV Backend — src/controllers/healthController.js
 * Liveness + readiness probes used by load balancers and monitors.
 */
'use strict';

const fingerprintService = require('../services/positioning/fingerprintService');
const fusionService      = require('../services/positioning/fusionService');
const constants          = require('../utils/constants');

function liveness(req, res) {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
}

function readiness(req, res) {
  res.json({
    status          : 'ok',
    demoMode        : constants.DEMO_MODE,
    activeSessions  : fusionService.activeSessionCount(),
    fingerprintCount: fingerprintService.getFingerprintCount(),
    uptime          : Math.floor(process.uptime()),
    nodeVersion     : process.version,
  });
}

module.exports = { liveness, readiness };
