/**
 * URNAV Backend — src/validators/index.js
 * ============================================================
 * express-validator rule sets for every API endpoint.
 * Import the relevant array and spread into the route:
 *   router.post('/route', [...validators.routeRequest], controller)
 *
 * The validate() helper runs the rules and returns 422 with
 * a structured error list on failure.
 * ============================================================
 */

'use strict';

const { body, query, param, validationResult } = require('express-validator');

// ── Re-usable rule blocks ────────────────────────────────────

const isFloatPos = (field) =>
  body(field).isFloat({ min: 0 }).withMessage(`${field} must be a non-negative number`);

const isInt = (field) =>
  body(field).isInt({ min: 1 }).withMessage(`${field} must be a positive integer`);

const isString = (field) =>
  body(field).isString().trim().notEmpty().withMessage(`${field} is required`);

// ── Validator groups ─────────────────────────────────────────

/** POST /navigation/route */
const routeRequest = [
  isString('startNodeId'),
  isString('destNodeId'),
  body('buildingId').optional().isString().trim(),
];

/** POST /navigation/position/wifi */
const wifiFixRequest = [
  isString('sessionId'),
  body('liveScan')
    .isObject()
    .withMessage('liveScan must be an object of { bssid: rssi } pairs'),
  body('liveScan.*')
    .isFloat({ min: -120, max: 0 })
    .withMessage('Each RSSI value must be between -120 and 0'),
  body('buildingId').optional().isString().trim(),
];

/** POST /navigation/position/step */
const stepRequest = [
  isString('sessionId'),
  body('dx').isFloat().withMessage('dx must be a float'),
  body('dy').isFloat().withMessage('dy must be a float'),
];

/** POST /navigation/session/start */
const startSessionRequest = [
  isString('sessionId'),
  isFloatPos('x'),
  isFloatPos('y'),
  isInt('floor'),
];

/** POST /navigation/instructions */
const instructionsRequest = [
  body('waypoints')
    .isArray({ min: 1 })
    .withMessage('waypoints must be a non-empty array'),
  body('waypoints.*.id').isString().withMessage('Each waypoint must have an id'),
  body('waypoints.*.x').isFloat().withMessage('Each waypoint must have x'),
  body('waypoints.*.y').isFloat().withMessage('Each waypoint must have y'),
  body('waypoints.*.floor').isInt({ min: 1 }).withMessage('Each waypoint must have a valid floor'),
];

/** GET /rooms?q=... */
const roomSearchQuery = [
  query('q').isString().trim().notEmpty().withMessage('Query parameter q is required'),
  query('building').optional().isString().trim(),
];

/** POST /survey/session */
const surveySessionRequest = [
  isString('buildingId'),
  isInt('floor'),
];

/** POST /survey/fingerprint */
const fingerprintRequest = [
  isString('sessionId'),
  isString('buildingId'),
  isFloatPos('x'),
  isFloatPos('y'),
  isInt('floor'),
  body('bssidMap')
    .isObject()
    .withMessage('bssidMap must be an object of { bssid: rssi } pairs'),
];

// ── Middleware: run rules and return 422 on failure ──────────

/**
 * Run after a validator array in the route chain.
 * Returns 422 Unprocessable Entity with a structured error list.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(422).json({
    error  : 'Validation failed',
    details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = {
  routeRequest,
  wifiFixRequest,
  stepRequest,
  startSessionRequest,
  instructionsRequest,
  roomSearchQuery,
  surveySessionRequest,
  fingerprintRequest,
  validate,
};
