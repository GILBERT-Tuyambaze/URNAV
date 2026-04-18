/**
 * URNAV Backend — src/utils/constants.js
 * ============================================================
 * Single source of truth for all magic numbers used across
 * the positioning, navigation, and survey services.
 *
 * Override most of these via .env for easy tuning in production.
 * ============================================================
 */

'use strict';

module.exports = {
  // ── Demo / Data source ────────────────────────────────────
  DEMO_MODE: process.env.DEMO_MODE === 'true',

  // ── k-NN Fingerprinting ───────────────────────────────────
  KNN_K: Number(process.env.KNN_K) || 3,           // neighbours used in weighted average
  MIN_COMMON_BSSIDS: 1,                             // skip fingerprints with zero overlapping APs

  // ── Kalman Filter (sensor fusion) ─────────────────────────
  KALMAN_PROCESS_NOISE_Q: 0.1,                      // IMU trust (small = trust IMU drift less)
  KALMAN_MEASUREMENT_NOISE_R: 4.0,                  // Wi-Fi trust (larger = smoother but slower)

  // ── IMU Dead Reckoning ────────────────────────────────────
  STEP_LENGTH_M: 0.75,                              // Weinberg model average step length (metres)
  STEP_MIN_INTERVAL_MS: 300,                        // minimum ms between valid step detections

  // ── Barometer / Floor Detection ───────────────────────────
  FLOOR_PRESSURE_DELTA_PA: Number(process.env.FLOOR_PRESSURE_DELTA_PA) || 10,
  BARO_SAMPLE_RATE_HZ: 1,

  // ── Navigation / Pathfinding ──────────────────────────────
  STAIRCASE_FLOOR_PENALTY_M: 20,                    // added to stair/lift edge weight
  WAYPOINT_ARRIVAL_RADIUS_M: Number(process.env.WAYPOINT_ARRIVAL_RADIUS_M) || 3,
  DESTINATION_ARRIVAL_RADIUS_M: Number(process.env.DESTINATION_ARRIVAL_RADIUS_M) || 5,

  // ── Wi-Fi Scanning ────────────────────────────────────────
  WIFI_SCAN_INTERVAL_MS: 3000,
  MIN_RSSI_THRESHOLD: -95,                          // values below this are unreliable

  // ── Firestore Collection Names ────────────────────────────
  COLLECTIONS: {
    ROOMS           : 'rooms',
    FINGERPRINTS    : 'fingerprints',
    BUILDINGS       : 'buildings',
    SURVEY_SESSIONS : 'survey_sessions',
  },

  // ── Firebase Storage Paths ────────────────────────────────
  STORAGE: {
    MAPS_PREFIX      : 'maps/',
    FLOORPLANS_PREFIX: 'floorplans/',
  },

  // ── Admin ─────────────────────────────────────────────────
  ADMIN_UID: process.env.ADMIN_UID || 'UNSET',
};
