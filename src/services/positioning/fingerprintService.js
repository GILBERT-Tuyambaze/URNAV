/**
 * URNAV Backend — src/services/positioning/fingerprintService.js
 * ============================================================
 * Wi-Fi fingerprint matching service.
 *
 * Implements the k-Nearest Neighbours algorithm described in
 * URNAV documentation §7.1 (Bahl & Padmanabhan 2000 / RADAR).
 *
 * In LIVE mode:
 *   loadFingerprints() downloads the full fingerprint collection
 *   for a building from Firestore into memory on startup.
 *   All subsequent matchPosition() calls run locally (no reads).
 *
 * In DEMO mode:
 *   seedFingerprints.js is loaded instead.
 *
 * Public API:
 *   loadFingerprints(buildingId)             → Promise<void>
 *   matchPosition(liveScan, floor?)          → { x, y, floor, confidence }
 *   getFingerprintCount()                    → number
 * ============================================================
 */

'use strict';

const { db }                 = require('../../config/firebase');
const { SEED_FINGERPRINTS }  = require('../../data/seedFingerprints');
const { rssiDistance }       = require('../../utils/distance');
const constants              = require('../../utils/constants');
const logger                 = require('../../utils/logger');

// In-memory store: loaded once per building on startup
const _cache = {}; // { [buildingId]: fingerprint[] }

/**
 * Load all fingerprints for a given building into memory.
 * No-op if already loaded (cache hit).
 *
 * @param {string} buildingId  e.g. 'CST'
 * @returns {Promise<void>}
 */
async function loadFingerprints(buildingId = 'CST') {
  if (_cache[buildingId]) {
    logger.debug(`[Fingerprint] Cache hit for building '${buildingId}'`);
    return;
  }

  if (constants.DEMO_MODE) {
    _cache[buildingId] = SEED_FINGERPRINTS;
    logger.info(`[Fingerprint] DEMO — loaded ${SEED_FINGERPRINTS.length} seed fingerprints`);
    return;
  }

  // LIVE: stream all fingerprints from Firestore
  const snap = await db
    .collection(constants.COLLECTIONS.FINGERPRINTS)
    .where('buildingId', '==', buildingId)
    .get();

  _cache[buildingId] = snap.docs.map((d) => d.data());
  logger.info(`[Fingerprint] LIVE — loaded ${_cache[buildingId].length} fingerprints for '${buildingId}'`);
}

/**
 * Match a live Wi-Fi scan against the in-memory fingerprint database
 * using weighted k-Nearest Neighbours.
 *
 * @param {Object.<string,number>} liveScan   { bssid: rssi }
 * @param {string} [buildingId='CST']
 * @param {number} [k]                         override KNN_K if needed
 * @returns {{ x:number, y:number, floor:number, confidence:number }}
 * @throws {Error} if fingerprints not loaded
 */
function matchPosition(liveScan, buildingId = 'CST', k = constants.KNN_K) {
  const fingerprints = _cache[buildingId];
  if (!fingerprints || fingerprints.length === 0) {
    throw new Error(`Fingerprints not loaded for building '${buildingId}'. Call loadFingerprints() first.`);
  }

  // Step 1: Compute RSSI-space distance from liveScan to every stored fingerprint
  const distances = fingerprints.map((fp) => ({
    fp,
    d: rssiDistance(liveScan, fp.bssidMap),
  }));

  // Step 2: Sort ascending by distance, take k nearest
  const nearest = distances
    .filter((item) => item.d !== Infinity)
    .sort((a, b) => a.d - b.d)
    .slice(0, k);

  if (nearest.length === 0) {
    throw new Error('No fingerprint overlap with live scan — ensure at least one shared BSSID.');
  }

  // Step 3: Weighted average position (weight = 1 / distance)
  // Exact tie (d=0) is handled by adding a tiny epsilon
  const weights = nearest.map((item) => 1 / (item.d + 0.001));
  const totalW  = weights.reduce((s, w) => s + w, 0);

  const x     = nearest.reduce((s, item, i) => s + (item.fp.x * weights[i]), 0) / totalW;
  const y     = nearest.reduce((s, item, i) => s + (item.fp.y * weights[i]), 0) / totalW;
  const floor = nearest[0].fp.floor; // floor from the single nearest match

  const confidence = 1 / (nearest[0].d + 0.001); // higher = more confident

  logger.debug(`[Fingerprint] match → x=${x.toFixed(2)}, y=${y.toFixed(2)}, floor=${floor}, conf=${confidence.toFixed(3)}`);

  return { x, y, floor, confidence };
}

/**
 * @returns {number} number of fingerprints loaded for all buildings
 */
function getFingerprintCount(buildingId = 'CST') {
  return (_cache[buildingId] || []).length;
}

/**
 * Clear the in-memory cache (useful for testing or hot-reload).
 */
function clearCache() {
  Object.keys(_cache).forEach((k) => delete _cache[k]);
}

module.exports = { loadFingerprints, matchPosition, getFingerprintCount, clearCache };
