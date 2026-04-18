/**
 * URNAV Backend — tests/unit/kalman.test.js
 * Unit tests for the 2D Kalman filter.
 */

'use strict';

const KalmanFilter2D = require('../../src/utils/kalman');

describe('KalmanFilter2D', () => {
  let kf;

  beforeEach(() => {
    kf = new KalmanFilter2D(0.1, 4.0);
    kf.init(0, 0);
  });

  test('init sets position to given coordinates', () => {
    kf.init(5, 10);
    const pos = kf.getPosition();
    expect(pos.x).toBe(5);
    expect(pos.y).toBe(10);
  });

  test('predict moves position by dx, dy', () => {
    kf.predict(1, 2);
    const pos = kf.getPosition();
    expect(pos.x).toBeCloseTo(1);
    expect(pos.y).toBeCloseTo(2);
  });

  test('predict increases uncertainty (P grows)', () => {
    const P0 = kf.P;
    kf.predict(1, 0);
    expect(kf.P).toBeGreaterThan(P0);
  });

  test('update corrects estimate toward measurement', () => {
    kf.predict(10, 10); // big step — far from reality
    kf.update(1, 1);    // Wi-Fi says we are at (1,1)
    const pos = kf.getPosition();
    // Position should have moved toward (1,1)
    expect(pos.x).toBeLessThan(10);
    expect(pos.y).toBeLessThan(10);
  });

  test('update reduces uncertainty (P shrinks)', () => {
    kf.predict(5, 5);
    const P_before = kf.P;
    kf.update(5, 5);
    expect(kf.P).toBeLessThan(P_before);
  });

  test('reset clears position and uncertainty', () => {
    kf.predict(20, 30);
    kf.reset();
    const pos = kf.getPosition();
    expect(pos.x).toBe(0);
    expect(pos.y).toBe(0);
    expect(pos.uncertainty).toBe(1);
  });

  test('multiple predict + update cycles converge', () => {
    // Simulate 5 steps towards (10, 10), corrected each time
    for (let i = 0; i < 5; i++) {
      kf.predict(2, 2);
      kf.update(10, 10);
    }
    const pos = kf.getPosition();
    // After 5 corrections the estimate should be close to (10,10)
    expect(pos.x).toBeGreaterThan(8);
    expect(pos.y).toBeGreaterThan(8);
  });
});
