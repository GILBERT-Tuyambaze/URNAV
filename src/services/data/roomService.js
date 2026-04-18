/**
 * URNAV Backend — src/services/data/roomService.js
 * ============================================================
 * Room search and retrieval.
 *
 * In LIVE mode: queries Firestore 'rooms' collection.
 *   • Text search: prefix match on lowercase name field.
 *   • Number search: exact match on 'number' field.
 *   • Results sorted by relevance (exact > prefix > partial).
 *
 * In DEMO mode: searches in-memory SEED_ROOMS array using
 * the same matching logic — offline-capable.
 *
 * Public API:
 *   searchRooms(query, buildingId?)   → Promise<Room[]>
 *   getRoomById(id)                   → Promise<Room|null>
 *   getRoomByNodeId(nodeId)           → Promise<Room|null>
 *   listRooms(buildingId?)            → Promise<Room[]>
 * ============================================================
 */

'use strict';

const { db }            = require('../../config/firebase');
const { SEED_ROOMS }    = require('../../data/seedRooms');
const constants         = require('../../utils/constants');
const logger            = require('../../utils/logger');

const COL = constants.COLLECTIONS.ROOMS;

/**
 * Search rooms by name, number, or description (case-insensitive).
 *
 * @param {string} query       Free-text search string
 * @param {string} [buildingId] Filter to a specific building
 * @returns {Promise<Room[]>}  Sorted by relevance, max 20 results
 */
async function searchRooms(query, buildingId = null) {
  if (!query || query.trim().length === 0) return [];

  const q = query.trim().toLowerCase();

  if (constants.DEMO_MODE) {
    return _searchInMemory(q, SEED_ROOMS, buildingId);
  }

  // LIVE: Firestore prefix search on the 'name_lower' field
  // Firestore doesn't support full-text; we use range query as a prefix match.
  let ref = db.collection(COL);
  if (buildingId) ref = ref.where('building', '==', buildingId);

  // Prefix range: name_lower >= q  AND  name_lower < q + '\uf8ff'
  const snap = await ref
    .where('name_lower', '>=', q)
    .where('name_lower', '<', q + '\uf8ff')
    .limit(20)
    .get();

  const byName = snap.docs.map((d) => d.data());

  // Also try exact number match
  let byNumber = [];
  if (/^\d+$/.test(q)) {
    let numRef = db.collection(COL).where('number', '==', q);
    if (buildingId) numRef = numRef.where('building', '==', buildingId);
    const numSnap = await numRef.limit(5).get();
    byNumber = numSnap.docs.map((d) => d.data());
  }

  // Merge, deduplicate by id, number matches first
  const merged = [...byNumber, ...byName];
  const seen   = new Set();
  return merged.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}

/**
 * Retrieve a single room by its document ID.
 * @param {string} id
 * @returns {Promise<Room|null>}
 */
async function getRoomById(id) {
  if (constants.DEMO_MODE) {
    return SEED_ROOMS.find((r) => r.id === id) || null;
  }
  const doc = await db.collection(COL).doc(id).get();
  return doc.exists ? doc.data() : null;
}

/**
 * Find the room that maps to a given graph node ID.
 * Used during pathfinding to verify destination nodes.
 * @param {string} nodeId
 * @returns {Promise<Room|null>}
 */
async function getRoomByNodeId(nodeId) {
  if (constants.DEMO_MODE) {
    return SEED_ROOMS.find((r) => r.nodeId === nodeId) || null;
  }
  const snap = await db.collection(COL).where('nodeId', '==', nodeId).limit(1).get();
  return snap.empty ? null : snap.docs[0].data();
}

/**
 * List all rooms, optionally filtered by building.
 * @param {string} [buildingId]
 * @returns {Promise<Room[]>}
 */
async function listRooms(buildingId = null) {
  if (constants.DEMO_MODE) {
    return buildingId
      ? SEED_ROOMS.filter((r) => r.building === buildingId)
      : [...SEED_ROOMS];
  }
  let ref = db.collection(COL);
  if (buildingId) ref = ref.where('building', '==', buildingId);
  const snap = await ref.orderBy('number').get();
  return snap.docs.map((d) => d.data());
}

// ── Private helpers ──────────────────────────────────────────

function _searchInMemory(q, rooms, buildingId) {
  let candidates = buildingId ? rooms.filter((r) => r.building === buildingId) : rooms;

  return candidates
    .filter((r) => {
      const nameMatch   = r.name.toLowerCase().includes(q);
      const numberMatch = r.number === q || r.number.startsWith(q);
      const descMatch   = (r.description || '').toLowerCase().includes(q);
      return nameMatch || numberMatch || descMatch;
    })
    .sort((a, b) => {
      // Exact number match ranked highest
      const aExact = a.number === q ? 0 : a.name.toLowerCase().startsWith(q) ? 1 : 2;
      const bExact = b.number === q ? 0 : b.name.toLowerCase().startsWith(q) ? 1 : 2;
      return aExact - bExact;
    })
    .slice(0, 20);
}

module.exports = { searchRooms, getRoomById, getRoomByNodeId, listRooms };
