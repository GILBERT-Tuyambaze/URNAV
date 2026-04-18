/**
 * URNAV Backend — src/controllers/navigationController.js
 * ============================================================
 * Handles all navigation-related endpoints:
 *
 *   POST /navigation/session/start     — open a fusion session
 *   DELETE /navigation/session/:id     — close a fusion session
 *   POST /navigation/position/wifi     — apply Wi-Fi fix
 *   POST /navigation/position/step     — apply IMU step delta
 *   POST /navigation/position/recalibrate — hard-reset position
 *   GET  /navigation/position/:id      — read current position
 *   POST /navigation/route             — compute A* route
 *   POST /navigation/instructions      — waypoints → sentences
 * ============================================================
 */

'use strict';

const fingerprintService = require('../services/positioning/fingerprintService');
const fusionService      = require('../services/positioning/fusionService');
const pathfindingService = require('../services/navigation/pathfindingService');
const instructionService = require('../services/navigation/instructionService');
const logger             = require('../utils/logger');

// ── Session ──────────────────────────────────────────────────

/**
 * POST /navigation/session/start
 * Body: { sessionId, x, y, floor, buildingId? }
 */
async function startSession(req, res, next) {
  try {
    const { sessionId, x, y, floor, buildingId = 'CST' } = req.body;

    // Ensure fingerprints are loaded before any session begins
    await fingerprintService.loadFingerprints(buildingId);
    // Ensure map is loaded
    await pathfindingService.loadMap(buildingId);

    fusionService.startSession(sessionId, { x, y, floor });

    res.status(201).json({
      sessionId,
      position: { x, y, floor },
      message : 'Navigation session started',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /navigation/session/:sessionId
 */
async function endSession(req, res, next) {
  try {
    fusionService.endSession(req.params.sessionId);
    res.json({ message: 'Session ended' });
  } catch (err) {
    next(err);
  }
}

// ── Position Updates ─────────────────────────────────────────

/**
 * POST /navigation/position/wifi
 * Body: { sessionId, liveScan: { bssid: rssi }, buildingId? }
 * Runs k-NN match then updates Kalman filter.
 */
async function applyWifiFix(req, res, next) {
  try {
    const { sessionId, liveScan, buildingId = 'CST' } = req.body;

    const match    = fingerprintService.matchPosition(liveScan, buildingId);
    const position = fusionService.applyWifiFix(sessionId, match.x, match.y, match.floor);

    res.json({ position, fingerprint: { confidence: match.confidence } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /navigation/position/step
 * Body: { sessionId, dx, dy }
 * Applies dead-reckoning delta to the Kalman filter.
 */
async function applyStep(req, res, next) {
  try {
    const { sessionId, dx, dy } = req.body;
    const position = fusionService.applyStep(sessionId, dx, dy);
    res.json({ position });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /navigation/position/recalibrate
 * Body: { sessionId, x, y, floor }
 */
async function recalibrate(req, res, next) {
  try {
    const { sessionId, x, y, floor } = req.body;
    const position = fusionService.recalibrate(sessionId, x, y, floor);
    res.json({ position, message: 'Position recalibrated' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /navigation/position/:sessionId
 */
async function getPosition(req, res, next) {
  try {
    const position = fusionService.getPosition(req.params.sessionId);
    if (!position) return res.status(404).json({ error: 'Session not found' });
    res.json({ position });
  } catch (err) {
    next(err);
  }
}

// ── Routing ──────────────────────────────────────────────────

/**
 * POST /navigation/route
 * Body: { startNodeId, destNodeId, buildingId? }
 * Returns ordered waypoint array + instructions.
 */
async function computeRoute(req, res, next) {
  try {
    const { startNodeId, destNodeId, buildingId = 'CST' } = req.body;

    const graph    = await pathfindingService.loadMap(buildingId);
    const waypoints = pathfindingService.computeRoute(startNodeId, destNodeId, graph);
    const instructions = instructionService.generateInstructions(waypoints);

    const totalDistanceM = waypoints.reduce((sum, wp, i) => {
      if (i === 0) return 0;
      const prev = waypoints[i - 1];
      return sum + Math.sqrt((wp.x - prev.x) ** 2 + (wp.y - prev.y) ** 2);
    }, 0);

    res.json({
      waypoints,
      instructions,
      summary: {
        totalDistanceM: Math.round(totalDistanceM * 10) / 10,
        floorsTraversed: [...new Set(waypoints.map((w) => w.floor))],
        waypointCount  : waypoints.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /navigation/instructions
 * Body: { waypoints[] }  — re-generate instructions from a known route.
 */
async function generateInstructions(req, res, next) {
  try {
    const { waypoints } = req.body;
    const instructions  = instructionService.generateInstructions(waypoints);
    res.json({ instructions });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /navigation/nearest-node
 * Body: { x, y, floor, buildingId? }
 * Snaps a free position to the nearest graph node.
 */
async function findNearestNode(req, res, next) {
  try {
    const { x, y, floor, buildingId = 'CST' } = req.body;
    const graph = await pathfindingService.loadMap(buildingId);
    const node  = pathfindingService.findNearestNode(x, y, floor, graph);
    res.json({ node });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startSession,
  endSession,
  applyWifiFix,
  applyStep,
  recalibrate,
  getPosition,
  computeRoute,
  generateInstructions,
  findNearestNode,
};
