/**
 * URNAV Backend — src/services/navigation/instructionService.js
 * ============================================================
 * Converts an ordered list of waypoint nodes into a list of
 * plain-English turn-by-turn navigation instructions.
 *
 * Algorithm (from URNAV documentation §3.4 — instructionService):
 *   • Iterate waypoints pairwise, compute turn angle between
 *     consecutive segments using headingDeg() + turnAngle().
 *   • |angle| < 30°        → "Continue straight"
 *   • 30–150°, angle > 0   → "Turn right"
 *   • 30–150°, angle < 0   → "Turn left"
 *   • |angle| > 150°       → "Turn around"
 *   • node.type === stairs  → "Take the stairs [up|down] to Floor N"
 *   • node.type === lift    → "Take the elevator to Floor N"
 *   • Each instruction includes distance: "Walk 15 m, then turn left"
 *
 * Public API:
 *   generateInstructions(waypoints[])  → instruction[]
 * ============================================================
 */

'use strict';

const { euclidean2D, headingDeg, turnAngle } = require('../../utils/distance');

/**
 * Generate navigation instructions from a route waypoint array.
 *
 * @param {Node[]} waypoints   Ordered array of graph nodes (start → dest)
 * @returns {Instruction[]}
 *
 * @typedef {Object} Instruction
 * @property {string}  text        Human-readable sentence
 * @property {string}  direction   'straight' | 'left' | 'right' | 'around' | 'up' | 'down' | 'arrival'
 * @property {number}  distanceM   Metres to travel for this instruction
 * @property {string}  nodeId      ID of the node where this instruction applies
 * @property {number}  floor       Floor number at this instruction
 */
function generateInstructions(waypoints) {
  if (!Array.isArray(waypoints) || waypoints.length === 0) return [];
  if (waypoints.length === 1) {
    return [{
      text      : `You are at your destination: ${waypoints[0].label || waypoints[0].id}`,
      direction : 'arrival',
      distanceM : 0,
      nodeId    : waypoints[0].id,
      floor     : waypoints[0].floor,
    }];
  }

  const instructions = [];
  let segmentStart   = 0;   // index of the node where the current segment began
  let segmentDist    = 0;   // accumulated metres for the current segment

  for (let i = 0; i < waypoints.length - 1; i++) {
    const curr = waypoints[i];
    const next = waypoints[i + 1];

    // Accumulate distance along this segment
    segmentDist += euclidean2D(curr, next);

    // ── Floor change (stairs / lift) ─────────────────────────
    if (next.floor !== curr.floor) {
      const goingUp  = next.floor > curr.floor;
      const isLift   = next.type === 'lift' || curr.type === 'lift';
      const verb     = isLift ? 'Take the elevator' : 'Take the stairs';
      const dir      = goingUp ? 'up' : 'down';

      instructions.push({
        text      : `Walk ${_fmt(segmentDist)}, then ${verb} ${dir} to Floor ${next.floor}.`,
        direction : dir,
        distanceM : Math.round(segmentDist * 10) / 10,
        nodeId    : curr.id,
        floor     : curr.floor,
      });

      segmentStart = i + 1;
      segmentDist  = 0;
      continue;
    }

    // ── Detect turn at the NEXT node ─────────────────────────
    // We need a third point to compute the turn angle.
    const afterNext = waypoints[i + 2];
    if (!afterNext) continue; // last segment — handled below

    const headingIn  = headingDeg(curr,     next);
    const headingOut = headingDeg(next,      afterNext);
    const turn       = turnAngle(headingIn, headingOut);

    let direction;
    let verb;

    if (Math.abs(turn) < 30) {
      direction = 'straight';
      verb      = 'continue straight';
    } else if (Math.abs(turn) > 150) {
      direction = 'around';
      verb      = 'turn around';
    } else if (turn > 0) {
      direction = 'right';
      verb      = 'turn right';
    } else {
      direction = 'left';
      verb      = 'turn left';
    }

    // Only emit an instruction when there is a significant turn
    if (direction !== 'straight') {
      instructions.push({
        text      : `Walk ${_fmt(segmentDist)}, then ${verb}.`,
        direction,
        distanceM : Math.round(segmentDist * 10) / 10,
        nodeId    : curr.id,
        floor     : curr.floor,
      });
      segmentStart = i + 1;
      segmentDist  = 0;
    }
  }

  // ── Final "arrive" instruction ───────────────────────────────
  const dest = waypoints[waypoints.length - 1];
  instructions.push({
    text      : `Walk ${_fmt(segmentDist)} and you will arrive at ${dest.label || dest.id}.`,
    direction : 'arrival',
    distanceM : Math.round(segmentDist * 10) / 10,
    nodeId    : dest.id,
    floor     : dest.floor,
  });

  return instructions;
}

// ── Private helpers ──────────────────────────────────────────

/** Format a distance in metres for display: "15 m" or "1.5 m" */
function _fmt(metres) {
  const rounded = Math.round(metres);
  return `${rounded} m`;
}

module.exports = { generateInstructions };
