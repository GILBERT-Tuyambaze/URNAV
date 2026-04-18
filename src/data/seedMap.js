/**
 * URNAV Backend — src/data/seedMap.js
 * ============================================================
 * Demo-mode corridor graph for the CST (College of Science
 * and Technology) building — 2 floors.
 *
 * Node types:
 *   entry    — building entrance (outdoor → indoor handoff)
 *   corridor — walkable junction or mid-corridor waypoint
 *   room     — destination node at a room doorway
 *   stairs   — staircase landing (links floors via high-weight edge)
 *   lift     — elevator landing
 *
 * Edge weights are Euclidean distances in metres.
 * Staircase edges carry an extra STAIRCASE_FLOOR_PENALTY_M to
 * discourage unnecessary floor changes in A* routing.
 *
 * Coordinate origin: building south-west corner = (0, 0).
 * X axis: east; Y axis: north.
 *
 * Replace this with the real surveyed JSON once the physical
 * survey is complete (Section 5.5 of project documentation).
 * ============================================================
 */

'use strict';

const SEED_MAP = {
  buildingId : 'CST',
  floors     : [1, 2],

  nodes: [
    // ── Floor 1 ─────────────────────────────────────────────
    { id: 'entry',      x: 5,  y: 0,  floor: 1, type: 'entry',    label: 'Main Entrance' },
    { id: 'c_1_0',     x: 5,  y: 2,  floor: 1, type: 'corridor',  label: 'Lobby corridor' },
    { id: 'c_1_1',     x: 5,  y: 4,  floor: 1, type: 'corridor',  label: 'Central hall' },
    { id: 'c_1_2',     x: 5,  y: 6,  floor: 1, type: 'corridor',  label: 'Junction A' },
    { id: 'c_1_3',     x: 2,  y: 6,  floor: 1, type: 'corridor',  label: 'West wing' },
    { id: 'c_1_4',     x: 8,  y: 6,  floor: 1, type: 'corridor',  label: 'East wing' },
    { id: 'stairs_1a', x: 9,  y: 6,  floor: 1, type: 'stairs',    label: 'Staircase A — Floor 1' },
    { id: 'lift_1',    x: 9,  y: 4,  floor: 1, type: 'lift',      label: 'Elevator — Floor 1' },
    { id: 'room_101',  x: 1,  y: 6,  floor: 1, type: 'room',      label: 'Room 101', roomId: 'R101' },
    { id: 'room_102',  x: 2,  y: 8,  floor: 1, type: 'room',      label: 'Room 102', roomId: 'R102' },
    { id: 'room_103',  x: 8,  y: 8,  floor: 1, type: 'room',      label: 'Room 103', roomId: 'R103' },

    // ── Floor 2 ─────────────────────────────────────────────
    // Staircase nodes have same (x,y) as floor-1 counterparts
    { id: 'stairs_2a', x: 9,  y: 6,  floor: 2, type: 'stairs',    label: 'Staircase A — Floor 2' },
    { id: 'lift_2',    x: 9,  y: 4,  floor: 2, type: 'lift',      label: 'Elevator — Floor 2' },
    { id: 'c_2_1',    x: 7,  y: 6,  floor: 2, type: 'corridor',   label: 'Floor 2 east corridor' },
    { id: 'c_2_2',    x: 5,  y: 6,  floor: 2, type: 'corridor',   label: 'Floor 2 junction' },
    { id: 'c_2_3',    x: 2,  y: 6,  floor: 2, type: 'corridor',   label: 'Floor 2 west corridor' },
    { id: 'room_201',  x: 1,  y: 6,  floor: 2, type: 'room',      label: 'Room 201', roomId: 'R201' },
    { id: 'room_202',  x: 2,  y: 8,  floor: 2, type: 'room',      label: 'Room 202', roomId: 'R202' },
    { id: 'room_203',  x: 5,  y: 8,  floor: 2, type: 'room',      label: 'Room 203', roomId: 'R203' },
  ],

  edges: [
    // ── Floor 1 connections ──────────────────────────────────
    { from: 'entry',      to: 'c_1_0',    weight: 2.0  },
    { from: 'c_1_0',     to: 'c_1_1',    weight: 2.0  },
    { from: 'c_1_1',     to: 'c_1_2',    weight: 2.0  },
    { from: 'c_1_2',     to: 'c_1_3',    weight: 3.0  },
    { from: 'c_1_2',     to: 'c_1_4',    weight: 3.0  },
    { from: 'c_1_3',     to: 'room_101', weight: 1.0  },
    { from: 'c_1_3',     to: 'room_102', weight: 2.2  },
    { from: 'c_1_4',     to: 'stairs_1a',weight: 1.0  },
    { from: 'c_1_4',     to: 'room_103', weight: 2.2  },
    { from: 'c_1_1',     to: 'lift_1',   weight: 3.2  },

    // ── Vertical connections (floor-change edges) ────────────
    // Weight = floor penalty (20 m) to deter unnecessary floor changes
    { from: 'stairs_1a', to: 'stairs_2a', weight: 20.0, type: 'stairs' },
    { from: 'lift_1',    to: 'lift_2',    weight: 20.0, type: 'lift'   },

    // ── Floor 2 connections ──────────────────────────────────
    { from: 'stairs_2a', to: 'c_2_1',    weight: 2.0  },
    { from: 'lift_2',    to: 'c_2_1',    weight: 2.5  },
    { from: 'c_2_1',     to: 'c_2_2',    weight: 2.0  },
    { from: 'c_2_2',     to: 'c_2_3',    weight: 3.0  },
    { from: 'c_2_3',     to: 'room_201', weight: 1.0  },
    { from: 'c_2_3',     to: 'room_202', weight: 2.2  },
    { from: 'c_2_2',     to: 'room_203', weight: 2.2  },
  ],
};

module.exports = { SEED_MAP };
