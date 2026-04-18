/**
 * URNAV Backend — src/routes/navigation.js
 *
 * Base path: /api/v1/navigation
 *
 * POST   /session/start              — open a Kalman session
 * DELETE /session/:sessionId         — close session
 * POST   /position/wifi              — apply Wi-Fi fix
 * POST   /position/step              — apply IMU step
 * POST   /position/recalibrate       — hard reset position
 * GET    /position/:sessionId        — read current position
 * POST   /route                      — compute A* route
 * POST   /instructions               — waypoints → instructions
 * POST   /nearest-node               — snap (x,y,floor) to graph
 */
'use strict';

const router  = require('express').Router();
const ctrl    = require('../controllers/navigationController');
const v       = require('../validators');

router.post('/session/start',        [...v.startSessionRequest, v.validate], ctrl.startSession);
router.delete('/session/:sessionId',                                          ctrl.endSession);

router.post('/position/wifi',        [...v.wifiFixRequest, v.validate],      ctrl.applyWifiFix);
router.post('/position/step',        [...v.stepRequest,    v.validate],      ctrl.applyStep);
router.post('/position/recalibrate', [...v.startSessionRequest, v.validate], ctrl.recalibrate);
router.get ('/position/:sessionId',                                           ctrl.getPosition);

router.post('/route',                [...v.routeRequest, v.validate],        ctrl.computeRoute);
router.post('/instructions',         [...v.instructionsRequest, v.validate], ctrl.generateInstructions);
router.post('/nearest-node',                                                  ctrl.findNearestNode);

module.exports = router;
