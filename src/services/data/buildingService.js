/**
 * URNAV Backend — src/services/data/buildingService.js
 * ============================================================
 * Building registry service.
 * Supports multiple buildings — the architecture is designed
 * so that CST is just the first entry in a scalable registry.
 *
 * In DEMO mode: serves SEED_BUILDINGS from seedRooms.js.
 * In LIVE mode: reads/writes Firestore 'buildings' collection.
 *
 * Public API:
 *   listBuildings()              → Promise<Building[]>
 *   getBuildingById(id)          → Promise<Building|null>
 * ============================================================
 */

'use strict';

const { db }               = require('../../config/firebase');
const { SEED_BUILDINGS }   = require('../../data/seedRooms');
const constants            = require('../../utils/constants');

const COL = constants.COLLECTIONS.BUILDINGS;

async function listBuildings() {
  if (constants.DEMO_MODE) return [...SEED_BUILDINGS];
  const snap = await db.collection(COL).orderBy('name').get();
  return snap.docs.map((d) => d.data());
}

async function getBuildingById(id) {
  if (constants.DEMO_MODE) return SEED_BUILDINGS.find((b) => b.id === id) || null;
  const doc = await db.collection(COL).doc(id).get();
  return doc.exists ? doc.data() : null;
}

module.exports = { listBuildings, getBuildingById };
