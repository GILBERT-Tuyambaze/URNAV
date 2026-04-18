/**
 * URNAV Backend — src/utils/kalman.js
 * ============================================================
 * Lightweight 2D Kalman filter for fusing Wi-Fi position fixes
 * with IMU dead-reckoning deltas.
 *
 * State vector: [x, y] (position only — velocity handled by
 * the caller via dead-reckoning steps).
 *
 * Algorithm:
 *   predict(dx, dy)     — IMU step moves position estimate;
 *                         uncertainty (P) grows by Q per step.
 *   update(measX, measY)— Wi-Fi fix corrects estimate;
 *                         Kalman gain K blends old vs new;
 *                         P shrinks toward Wi-Fi accuracy.
 *
 * Default tuning (from URNAV documentation §7.3):
 *   Q = 0.1  (process noise — how much we trust each IMU step)
 *   R = 4.0  (measurement noise — Wi-Fi ≈ 2 m accuracy squared)
 *
 * These values were empirically tuned for indoor environments.
 * Increase R if the Wi-Fi jitters; decrease Q if IMU drifts.
 * ============================================================
 */

'use strict';

class KalmanFilter2D {
  /**
   * @param {number} [Q=0.1]  Process noise (IMU trust)
   * @param {number} [R=4.0]  Measurement noise (Wi-Fi trust)
   */
  constructor(Q = 0.1, R = 4.0) {
    this.x = 0;   // current x estimate (metres)
    this.y = 0;   // current y estimate (metres)
    this.P = 1;   // estimate uncertainty (scalar, shared for x & y)
    this.Q = Q;   // process noise covariance
    this.R = R;   // measurement noise covariance
  }

  /**
   * Seed the filter with a known starting position.
   * Call this once after the first Wi-Fi fix is available.
   * @param {number} x
   * @param {number} y
   */
  init(x, y) {
    this.x = x;
    this.y = y;
    this.P = 1;
  }

  /**
   * Prediction step — apply an IMU dead-reckoning delta.
   * Called once per detected footstep.
   * @param {number} dx  displacement in x (metres)
   * @param {number} dy  displacement in y (metres)
   * @returns {{x:number, y:number}}
   */
  predict(dx, dy) {
    this.x += dx;
    this.y += dy;
    this.P += this.Q; // uncertainty grows with each step
    return { x: this.x, y: this.y };
  }

  /**
   * Update step — correct estimate with a Wi-Fi position fix.
   * Called every time a new k-NN match is available (~3 s).
   * @param {number} measX  measured x from fingerprint match
   * @param {number} measY  measured y from fingerprint match
   * @returns {{x:number, y:number, P:number}}
   */
  update(measX, measY) {
    const K = this.P / (this.P + this.R); // Kalman gain (0 → trust estimate; 1 → trust measurement)
    this.x += K * (measX - this.x);
    this.y += K * (measY - this.y);
    this.P *= (1 - K); // uncertainty shrinks after correction
    return { x: this.x, y: this.y, P: this.P };
  }

  /**
   * Reset the filter — e.g. after a significant position jump.
   */
  reset() {
    this.x = 0;
    this.y = 0;
    this.P = 1;
  }

  /**
   * Current best-estimate position.
   * @returns {{x:number, y:number, uncertainty:number}}
   */
  getPosition() {
    return { x: this.x, y: this.y, uncertainty: this.P };
  }
}

module.exports = KalmanFilter2D;
