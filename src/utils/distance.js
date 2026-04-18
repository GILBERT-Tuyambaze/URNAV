/**
 * URNAV Backend — src/utils/distance.js
 * ============================================================
 * Pure geometry helpers used by fingerprinting (RSSI-space
 * Euclidean distance) and pathfinding (2D Euclidean distance).
 * No side effects — fully unit-testable.
 * ============================================================
 */

'use strict';

/**
 * 2D Euclidean distance between two (x, y) points (metres).
 * @param {{x:number, y:number}} a
 * @param {{x:number, y:number}} b
 * @returns {number}
 */
function euclidean2D(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/**
 * RSSI-space Euclidean distance between a live scan and a stored
 * fingerprint.  Only BSSIDs present in BOTH vectors are counted
 * (partial overlap is fine; zero overlap returns Infinity).
 *
 * Distance is normalised by the number of common BSSIDs so that
 * fingerprints with more overlapping APs are not unfairly penalised.
 *
 * @param {Object.<string,number>} liveScan    { bssid: rssi, ... }
 * @param {Object.<string,number>} storedBssids { bssid: rssi, ... }
 * @returns {number}
 */
function rssiDistance(liveScan, storedBssids) {
  const common = Object.keys(liveScan).filter((b) => storedBssids[b] !== undefined);

  if (common.length === 0) return Infinity;

  const sumSq = common.reduce((acc, bssid) => {
    const diff = liveScan[bssid] - storedBssids[bssid];
    return acc + diff * diff;
  }, 0);

  return Math.sqrt(sumSq / common.length); // normalised
}

/**
 * Heading angle in degrees between two (x, y) nodes.
 * 0° = north (positive y), clockwise positive.
 * @param {{x:number,y:number}} from
 * @param {{x:number,y:number}} to
 * @returns {number} degrees [0, 360)
 */
function headingDeg(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const deg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/**
 * Turn angle (signed) from headingA to headingB.
 * Positive = clockwise / right; negative = anti-clockwise / left.
 * @param {number} headingA degrees
 * @param {number} headingB degrees
 * @returns {number} degrees in range (-180, 180]
 */
function turnAngle(headingA, headingB) {
  let diff = headingB - headingA;
  while (diff > 180)  diff -= 360;
  while (diff <= -180) diff += 360;
  return diff;
}

module.exports = { euclidean2D, rssiDistance, headingDeg, turnAngle };
