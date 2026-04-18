/**
 * URNAV Backend — src/data/seedFingerprints.js
 * ============================================================
 * Demo-mode Wi-Fi fingerprint database.
 *
 * Each entry represents one survey point on the floor grid.
 * The BSSID values are fictional but realistic MAC addresses
 * (matching the three access points placed in the demo building).
 *
 * Grid: 5×5 points on floor 1, 5×5 on floor 2 (2-metre spacing).
 * The AP signal pattern simulates:
 *   - AP_01 near the south corridor (strong on floor 1, y < 5)
 *   - AP_02 near the centre corridor
 *   - AP_03 near the north wall / floor 2
 *
 * To generate real fingerprints: collect scans with SurveyScreen
 * and they will be stored in Firestore in this exact format.
 * ============================================================
 */

'use strict';

// Simulate signal strength using inverse-square-law approximation.
// rssi(d) = reference_rssi - 10 * n * log10(d)  (n=2.5 for indoor)
function rssiAt(refRssi, refDist, dist) {
  if (dist < 0.5) dist = 0.5;
  return Math.round(refRssi - 25 * Math.log10(dist / refDist));
}

// Access point positions (in metres from building origin)
const APs = {
  'AA:BB:CC:DD:EE:01': { x: 0,  y: 2  }, // south wall AP
  'AA:BB:CC:DD:EE:02': { x: 5,  y: 5  }, // centre corridor AP
  'AA:BB:CC:DD:EE:03': { x: 10, y: 8  }, // north/east AP
  'AA:BB:CC:DD:EE:04': { x: 2,  y: 10 }, // floor 2 AP (west)
};

const REF_RSSI = -40; // dBm at 1 metre from AP
const REF_DIST = 1;

/**
 * Generate a fingerprint for a given (x, y, floor).
 * Adds ±3 dBm random noise to mimic real-world variation.
 */
function makeFingerprint(x, y, floor) {
  const bssidMap = {};
  for (const [bssid, apPos] of Object.entries(APs)) {
    const dist = Math.sqrt((x - apPos.x) ** 2 + (y - apPos.y) ** 2) + (floor === 2 ? 4 : 0);
    const rssi = rssiAt(REF_RSSI, REF_DIST, dist) + Math.round((Math.random() - 0.5) * 6);
    // Only include APs with signal above minimum threshold (-90 dBm)
    if (rssi > -90) {
      bssidMap[bssid] = rssi;
    }
  }
  return {
    id      : `fp_${x}_${y}_${floor}`,
    x,
    y,
    floor,
    bssidMap,
  };
}

// Build the seed fingerprint array: 5×5 grid × 2 floors
const SEED_FINGERPRINTS = [];

for (let floor = 1; floor <= 2; floor++) {
  for (let xi = 0; xi <= 4; xi++) {
    for (let yi = 0; yi <= 4; yi++) {
      const x = xi * 2 + 1; // 1, 3, 5, 7, 9 metres
      const y = yi * 2 + 1; // 1, 3, 5, 7, 9 metres
      SEED_FINGERPRINTS.push(makeFingerprint(x, y, floor));
    }
  }
}

module.exports = { SEED_FINGERPRINTS };
