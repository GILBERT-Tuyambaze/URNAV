/**
 * URNAV Backend — tests/unit/distance.test.js
 */

'use strict';

const { euclidean2D, rssiDistance, headingDeg, turnAngle } = require('../../src/utils/distance');

describe('euclidean2D', () => {
  test('same point → 0', () => expect(euclidean2D({ x:0,y:0 }, { x:0,y:0 })).toBe(0));
  test('3-4-5 triangle', () => expect(euclidean2D({ x:0,y:0 }, { x:3,y:4 })).toBeCloseTo(5));
  test('negative coordinates', () => expect(euclidean2D({ x:-1,y:-1 }, { x:2,y:3 })).toBeCloseTo(5));
});

describe('rssiDistance', () => {
  const stored = { 'AA:BB': -50, 'CC:DD': -70 };

  test('identical scan → 0', () => expect(rssiDistance(stored, stored)).toBeCloseTo(0));

  test('partial overlap uses common BSSIDs only', () => {
    const live = { 'AA:BB': -60 }; // only 1 common BSSID
    const d = rssiDistance(live, stored);
    expect(d).toBeCloseTo(10); // diff = -60 - (-50) = -10 → sqrt(100/1)
  });

  test('no overlap → Infinity', () => {
    expect(rssiDistance({ 'ZZ:ZZ': -60 }, stored)).toBe(Infinity);
  });

  test('stronger signal (closer to stored) → smaller distance', () => {
    const near = { 'AA:BB': -51, 'CC:DD': -71 };
    const far  = { 'AA:BB': -65, 'CC:DD': -85 };
    expect(rssiDistance(near, stored)).toBeLessThan(rssiDistance(far, stored));
  });
});

describe('headingDeg', () => {
  test('north (positive y) → 0°', () =>
    expect(headingDeg({ x:0,y:0 }, { x:0,y:1 })).toBeCloseTo(0));

  test('east (positive x) → 90°', () =>
    expect(headingDeg({ x:0,y:0 }, { x:1,y:0 })).toBeCloseTo(90));

  test('south → 180°', () =>
    expect(headingDeg({ x:0,y:0 }, { x:0,y:-1 })).toBeCloseTo(180));

  test('west → 270°', () =>
    expect(headingDeg({ x:0,y:0 }, { x:-1,y:0 })).toBeCloseTo(270));
});

describe('turnAngle', () => {
  test('straight → 0', () => expect(turnAngle(0, 0)).toBe(0));
  test('right turn from north → east = +90', () => expect(turnAngle(0, 90)).toBe(90));
  test('left turn from east → north = -90', () => expect(turnAngle(90, 0)).toBe(-90));
  test('U-turn wraps correctly', () => expect(Math.abs(turnAngle(0, 180))).toBe(180));
  test('wrap around 360 boundary', () => expect(turnAngle(350, 10)).toBeCloseTo(20));
});
