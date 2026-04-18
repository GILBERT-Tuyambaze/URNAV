/**
 * URNAV Backend — src/services/positioning/fusionService.js
 * ============================================================
 * Sensor fusion engine — the heart of URNAV positioning.
 *
 * Combines two noisy sources into one smooth position estimate:
 *   • Wi-Fi k-NN fix  (~3 s interval, ~2 m accuracy)
 *   • IMU step delta  (every step, ~0.75 m, heading from gyro)
 *
 * Algorithm: 2D Kalman filter (see src/utils/kalman.js)
 *   predict()  called on every IMU step
 *   update()   called on every Wi-Fi fix
 *
 * This module is stateful — one KalmanFilter2D instance per
 * active navigation session.  Sessions are identified by a
 * sessionId string (UUID from the client).
 *
 * Public API:
 *   startSession(sessionId, initialPos)  → void
 *   applyStep(sessionId, dx, dy)         → position
 *   applyWifiFix(sessionId, x, y)        → position
 *   recalibrate(sessionId, x, y)         → position
 *   getPosition(sessionId)               → position | null
 *   endSession(sessionId)                → void
 * ============================================================
 */

'use strict';

const KalmanFilter2D = require('../../utils/kalman');
const constants      = require('../../utils/constants');
const logger         = require('../../utils/logger');

// Active navigation sessions: { sessionId → { filter, floor, lastUpdate } }
const _sessions = new Map();

/**
 * Start a new fusion session with a known starting position.
 *
 * @param {string} sessionId   UUID from client
 * @param {{ x:number, y:number, floor:number }} initialPos
 */
function startSession(sessionId, initialPos) {
  const filter = new KalmanFilter2D(
    constants.KALMAN_PROCESS_NOISE_Q,
    constants.KALMAN_MEASUREMENT_NOISE_R,
  );
  filter.init(initialPos.x, initialPos.y);

  _sessions.set(sessionId, {
    filter,
    floor      : initialPos.floor,
    lastUpdate : Date.now(),
  });

  logger.info(`[Fusion] Session started: ${sessionId} at (${initialPos.x}, ${initialPos.y}, floor ${initialPos.floor})`);
}

/**
 * Apply an IMU dead-reckoning step delta.
 * Called by the client after every detected footstep.
 *
 * dx/dy are already decomposed using:
 *   dx = STEP_LENGTH * sin(headingRad)
 *   dy = STEP_LENGTH * cos(headingRad)
 *
 * @param {string} sessionId
 * @param {number} dx  eastward delta (metres)
 * @param {number} dy  northward delta (metres)
 * @returns {{ x:number, y:number, floor:number, uncertainty:number }}
 */
function applyStep(sessionId, dx, dy) {
  const session = _getSession(sessionId);
  const pos = session.filter.predict(dx, dy);
  session.lastUpdate = Date.now();

  logger.debug(`[Fusion] IMU step → x=${pos.x.toFixed(2)}, y=${pos.y.toFixed(2)}`);

  return { ...pos, floor: session.floor, uncertainty: session.filter.P };
}

/**
 * Apply a Wi-Fi fingerprint fix as a Kalman measurement update.
 * Called every ~3 seconds when a new k-NN match is available.
 *
 * @param {string} sessionId
 * @param {number} x
 * @param {number} y
 * @param {number} floor
 * @returns {{ x:number, y:number, floor:number, uncertainty:number }}
 */
function applyWifiFix(sessionId, x, y, floor) {
  const session = _getSession(sessionId);
  const pos = session.filter.update(x, y);

  // Floor is determined by the Wi-Fi fix (most recent k-NN match)
  // Barometer confirmation is handled separately by the client
  session.floor = floor;
  session.lastUpdate = Date.now();

  logger.debug(`[Fusion] Wi-Fi fix → x=${pos.x.toFixed(2)}, y=${pos.y.toFixed(2)}, floor=${floor}`);

  return { ...pos, floor: session.floor, uncertainty: session.filter.P };
}

/**
 * Hard-reset the filter to a known position (e.g. after user taps
 * "Recalibrate" or barometer confirms a floor change).
 *
 * @param {string} sessionId
 * @param {number} x
 * @param {number} y
 * @param {number} floor
 * @returns {{ x:number, y:number, floor:number, uncertainty:number }}
 */
function recalibrate(sessionId, x, y, floor) {
  const session = _getSession(sessionId);
  session.filter.init(x, y);
  session.floor = floor;
  session.lastUpdate = Date.now();

  logger.info(`[Fusion] Recalibrated session ${sessionId} to (${x}, ${y}, floor ${floor})`);
  return { x, y, floor, uncertainty: session.filter.P };
}

/**
 * Get the current best-estimate position for a session.
 *
 * @param {string} sessionId
 * @returns {{ x:number, y:number, floor:number, uncertainty:number } | null}
 */
function getPosition(sessionId) {
  const session = _sessions.get(sessionId);
  if (!session) return null;
  const pos = session.filter.getPosition();
  return { ...pos, floor: session.floor };
}

/**
 * End and clean up a navigation session.
 * @param {string} sessionId
 */
function endSession(sessionId) {
  _sessions.delete(sessionId);
  logger.info(`[Fusion] Session ended: ${sessionId}`);
}

/**
 * @returns {number} number of active sessions
 */
function activeSessionCount() {
  return _sessions.size;
}

// ── Private helpers ──────────────────────────────────────────

function _getSession(sessionId) {
  const session = _sessions.get(sessionId);
  if (!session) {
    throw new Error(`Fusion session not found: '${sessionId}'. Call startSession() first.`);
  }
  return session;
}

module.exports = {
  startSession,
  applyStep,
  applyWifiFix,
  recalibrate,
  getPosition,
  endSession,
  activeSessionCount,
};
