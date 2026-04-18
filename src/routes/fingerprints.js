/**
 * URNAV Backend — src/routes/fingerprints.js
 * Base path: /api/v1/fingerprints
 *
 * GET  /count?building=CST  — fingerprint count in cache
 * POST /load                — pre-warm fingerprint cache
 */
'use strict';

const router = require('express').Router();
const ctrl   = require('../controllers/fingerprintsController');

router.get ('/count', ctrl.getCount);
router.post('/load',  ctrl.loadFingerprints);

module.exports = router;
