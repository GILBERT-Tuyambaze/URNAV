/**
 * URNAV Backend — src/controllers/fingerprintsController.js
 * Read-only endpoint — returns fingerprint coverage info.
 * Actual fingerprint matching happens inside navigationController.
 */
'use strict';

const fingerprintService = require('../services/positioning/fingerprintService');
const constants = require('../utils/constants');

/** GET /fingerprints/count?building=CST */
async function getCount(req, res, next) {
  try {
    const buildingId = req.query.building || 'CST';
    await fingerprintService.loadFingerprints(buildingId);
    res.json({
      buildingId,
      count    : fingerprintService.getFingerprintCount(buildingId),
      demoMode : constants.DEMO_MODE,
    });
  } catch (err) { next(err); }
}

/** POST /fingerprints/load — pre-warm cache for a building */
async function loadFingerprints(req, res, next) {
  try {
    const buildingId = req.body.buildingId || 'CST';
    await fingerprintService.loadFingerprints(buildingId);
    res.json({
      message  : 'Fingerprints loaded',
      count    : fingerprintService.getFingerprintCount(buildingId),
      buildingId,
    });
  } catch (err) { next(err); }
}

module.exports = { getCount, loadFingerprints };
