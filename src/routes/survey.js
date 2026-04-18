/**
 * URNAV Backend — src/routes/survey.js
 * Base path: /api/v1/survey
 *
 * All routes require a valid Firebase admin token.
 * In DEMO_MODE all routes return 403.
 *
 * POST   /session              — open a new survey session
 * GET    /session/:sessionId   — get session details
 * PATCH  /session/:sessionId/close — close a session
 * POST   /fingerprint          — save one fingerprint scan
 * GET    /session/:sessionId/export — export all fingerprints
 */
'use strict';

const router       = require('express').Router();
const ctrl         = require('../controllers/surveyController');
const requireAdmin = require('../middleware/requireAdmin');
const v            = require('../validators');

// Apply admin auth to every survey route
router.use(requireAdmin);

router.post  ('/session',                      [...v.surveySessionRequest, v.validate], ctrl.createSession);
router.get   ('/session/:sessionId',                                                     ctrl.getSession);
router.patch ('/session/:sessionId/close',                                               ctrl.closeSession);
router.post  ('/fingerprint',                  [...v.fingerprintRequest,   v.validate], ctrl.saveFingerprint);
router.get   ('/session/:sessionId/export',                                              ctrl.exportSession);

module.exports = router;
