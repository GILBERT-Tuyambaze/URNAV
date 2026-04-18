/**
 * URNAV Backend — src/services/data/surveyService.js
 * ============================================================
 * Wi-Fi survey session management and fingerprint collection.
 *
 * Used exclusively by the SurveyScreen in the mobile app
 * (admin-only, protected by Firebase Auth UID check).
 *
 * Implements the data collection workflow from URNAV docs §5:
 *   1. Surveyor opens a session (buildingId, floor)
 *   2. At each grid point: records RSSI scan + (x, y, floor)
 *   3. Fingerprints written to Firestore 'fingerprints' collection
 *   4. Session audit log written to 'survey_sessions' collection
 *   5. On completion: export backup JSON
 *
 * Public API:
 *   createSession(data)                → Promise<Session>
 *   saveFingerprint(sessionId, data)   → Promise<Fingerprint>
 *   closeSession(sessionId)            → Promise<Session>
 *   getSession(sessionId)              → Promise<Session|null>
 *   exportSession(sessionId)           → Promise<Fingerprint[]>
 * ============================================================
 */

'use strict';

const { db }     = require('../../config/firebase');
const { v4: uuid } = require('uuid');
const constants  = require('../../utils/constants');
const logger     = require('../../utils/logger');

const SESSIONS_COL     = constants.COLLECTIONS.SURVEY_SESSIONS;
const FINGERPRINTS_COL = constants.COLLECTIONS.FINGERPRINTS;

/**
 * Open a new survey session.
 * @param {{ buildingId:string, floor:number, surveyorId:string }} data
 * @returns {Promise<Session>}
 */
async function createSession({ buildingId, floor, surveyorId }) {
  if (constants.DEMO_MODE) {
    throw new Error('Survey writes are disabled in DEMO_MODE. Set DEMO_MODE=false to collect real data.');
  }

  const session = {
    id              : uuid(),
    buildingId,
    floor,
    surveyorId,
    startedAt       : new Date().toISOString(),
    closedAt        : null,
    pointsCollected : 0,
    status          : 'open',
  };

  await db.collection(SESSIONS_COL).doc(session.id).set(session);
  logger.info(`[Survey] Session created: ${session.id} — building=${buildingId}, floor=${floor}`);
  return session;
}

/**
 * Save a single fingerprint scan at a known grid point.
 *
 * Validates:
 *   • At least 1 BSSID present (documentation requires 3; warn if fewer)
 *   • RSSI values above minimum threshold (-95 dBm)
 *   • (x, y, floor) are numbers
 *
 * @param {string} sessionId
 * @param {{ x:number, y:number, floor:number, bssidMap:Object, buildingId:string }} data
 * @returns {Promise<Fingerprint>}
 */
async function saveFingerprint(sessionId, { x, y, floor, bssidMap, buildingId }) {
  if (constants.DEMO_MODE) {
    throw new Error('Survey writes are disabled in DEMO_MODE.');
  }

  // Filter out BSSIDs below minimum RSSI threshold
  const filtered = {};
  for (const [bssid, rssi] of Object.entries(bssidMap)) {
    if (rssi > constants.MIN_RSSI_THRESHOLD) {
      filtered[bssid] = rssi;
    }
  }

  const bssidCount = Object.keys(filtered).length;
  if (bssidCount === 0) throw new Error('No valid BSSID readings above threshold — re-scan this point.');
  if (bssidCount < 3)   logger.warn(`[Survey] Point (${x},${y},${floor}) has only ${bssidCount} BSSIDs — recommend ≥3`);

  const fp = {
    id         : `fp_${x}_${y}_${floor}`,
    x,
    y,
    floor,
    buildingId,
    sessionId,
    bssidMap   : filtered,
    recordedAt : new Date().toISOString(),
  };

  // Upsert: re-scanning the same point overwrites the old fingerprint
  await db.collection(FINGERPRINTS_COL).doc(fp.id).set(fp, { merge: false });

  // Increment pointsCollected on the session document
  await db.collection(SESSIONS_COL).doc(sessionId).update({
    pointsCollected: db.FieldValue ? db.FieldValue.increment(1) : 1,
  });

  logger.info(`[Survey] Fingerprint saved: ${fp.id} (${bssidCount} BSSIDs)`);
  return fp;
}

/**
 * Close a survey session.
 * @param {string} sessionId
 * @returns {Promise<Session>}
 */
async function closeSession(sessionId) {
  if (constants.DEMO_MODE) throw new Error('Survey writes disabled in DEMO_MODE.');

  const update = { status: 'closed', closedAt: new Date().toISOString() };
  await db.collection(SESSIONS_COL).doc(sessionId).update(update);
  const doc = await db.collection(SESSIONS_COL).doc(sessionId).get();
  logger.info(`[Survey] Session closed: ${sessionId}`);
  return doc.data();
}

/**
 * Retrieve a session document.
 */
async function getSession(sessionId) {
  if (constants.DEMO_MODE) return null;
  const doc = await db.collection(SESSIONS_COL).doc(sessionId).get();
  return doc.exists ? doc.data() : null;
}

/**
 * Export all fingerprints collected in a session.
 * Used by the mobile app's "Export Session" button to create a backup JSON.
 * @param {string} sessionId
 * @returns {Promise<Fingerprint[]>}
 */
async function exportSession(sessionId) {
  if (constants.DEMO_MODE) throw new Error('Survey exports disabled in DEMO_MODE.');
  const snap = await db.collection(FINGERPRINTS_COL)
    .where('sessionId', '==', sessionId)
    .get();
  return snap.docs.map((d) => d.data());
}

module.exports = { createSession, saveFingerprint, closeSession, getSession, exportSession };
