/**
 * URNAV Backend — tests/unit/fingerprintService.test.js
 */

'use strict';

// Force demo mode so no Firebase calls are made
process.env.DEMO_MODE = 'true';

const fp = require('../../src/services/positioning/fingerprintService');

beforeEach(() => fp.clearCache());

describe('fingerprintService — demo mode', () => {
  test('loadFingerprints populates cache', async () => {
    await fp.loadFingerprints('CST');
    expect(fp.getFingerprintCount('CST')).toBeGreaterThan(0);
  });

  test('loadFingerprints is idempotent (cache hit)', async () => {
    await fp.loadFingerprints('CST');
    const count1 = fp.getFingerprintCount('CST');
    await fp.loadFingerprints('CST');
    const count2 = fp.getFingerprintCount('CST');
    expect(count1).toBe(count2);
  });

  test('matchPosition returns x, y, floor, confidence', async () => {
    await fp.loadFingerprints('CST');
    // Use a scan matching seed AP BSSIDs
    const liveScan = {
      'AA:BB:CC:DD:EE:01': -50,
      'AA:BB:CC:DD:EE:02': -65,
      'AA:BB:CC:DD:EE:03': -80,
    };
    const result = fp.matchPosition(liveScan, 'CST');
    expect(typeof result.x).toBe('number');
    expect(typeof result.y).toBe('number');
    expect(typeof result.floor).toBe('number');
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.floor).toBeGreaterThanOrEqual(1);
  });

  test('matchPosition throws if fingerprints not loaded', () => {
    expect(() => fp.matchPosition({ 'AA:BB': -60 }, 'UNLOADED')).toThrow();
  });

  test('matchPosition throws on empty scan', async () => {
    await fp.loadFingerprints('CST');
    expect(() => fp.matchPosition({}, 'CST')).toThrow();
  });

  test('closer position gives higher confidence', async () => {
    await fp.loadFingerprints('CST');
    // Strong signals → near seed point (1,1,floor1) → high confidence
    const nearScan = { 'AA:BB:CC:DD:EE:01': -40, 'AA:BB:CC:DD:EE:02': -55 };
    // Weak signals → far from any seed point → lower confidence
    const farScan  = { 'AA:BB:CC:DD:EE:01': -90, 'AA:BB:CC:DD:EE:02': -90 };

    const near = fp.matchPosition(nearScan, 'CST');
    const far  = fp.matchPosition(farScan,  'CST');
    expect(near.confidence).toBeGreaterThan(far.confidence);
  });
});
