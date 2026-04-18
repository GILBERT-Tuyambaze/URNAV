/**
 * URNAV Backend — src/data/seedRooms.js
 * ============================================================
 * Demo-mode room registry.
 * In live mode, these records live in the Firestore 'rooms'
 * collection.  The roomService falls back to this list when
 * DEMO_MODE=true or when Firebase is unreachable.
 *
 * Fields:
 *   id          — Firestore document ID
 *   number      — printed room number on the door
 *   name        — human-readable name
 *   floor       — floor number (integer)
 *   building    — building code (matches buildings collection)
 *   nodeId      — matching node ID in the corridor graph
 *   description — brief note shown in search results
 * ============================================================
 */

'use strict';

const SEED_ROOMS = [
  // ── Floor 1 ────────────────────────────────────────────────
  {
    id          : 'R101',
    number      : '101',
    name        : 'Main Lecture Hall',
    floor       : 1,
    building    : 'CST',
    nodeId      : 'room_101',
    description : 'Capacity 120 — general lectures and seminars',
  },
  {
    id          : 'R102',
    number      : '102',
    name        : 'Physics Laboratory',
    floor       : 1,
    building    : 'CST',
    nodeId      : 'room_102',
    description : 'Undergraduate physics experiments',
  },
  {
    id          : 'R103',
    number      : '103',
    name        : 'Student Affairs Office',
    floor       : 1,
    building    : 'CST',
    nodeId      : 'room_103',
    description : 'Registration, transcripts, student support',
  },

  // ── Floor 2 ────────────────────────────────────────────────
  {
    id          : 'R201',
    number      : '201',
    name        : 'Computer Lab A',
    floor       : 2,
    building    : 'CST',
    nodeId      : 'room_201',
    description : 'Linux workstations — programming courses',
  },
  {
    id          : 'R202',
    number      : '202',
    name        : "Dean's Office",
    floor       : 2,
    building    : 'CST',
    nodeId      : 'room_202',
    description : 'Office of the Dean of CST Faculty',
  },
  {
    id          : 'R203',
    number      : '203',
    name        : 'Research Conference Room',
    floor       : 2,
    building    : 'CST',
    nodeId      : 'room_203',
    description : 'Postgraduate seminars and project defences',
  },
];

const SEED_BUILDINGS = [
  {
    id          : 'CST',
    name        : 'College of Science and Technology',
    floors      : [1, 2],
    entryNodeId : 'entry',
    description : 'Main CST building — demo building for URNAV v1.0',
  },
];

module.exports = { SEED_ROOMS, SEED_BUILDINGS };
