#!/usr/bin/env node
/**
 * URNAV Backend — scripts/seedFirebase.js
 * ============================================================
 * Uploads all seed data to Firebase so the app can switch from
 * DEMO_MODE=true to DEMO_MODE=false.
 *
 * Run ONCE after you have configured real Firebase credentials:
 *   node scripts/seedFirebase.js
 *
 * What it uploads:
 *   Firestore 'buildings'    ← SEED_BUILDINGS
 *   Firestore 'rooms'        ← SEED_ROOMS
 *   Firestore 'fingerprints' ← SEED_FINGERPRINTS (demo or real)
 *   Storage   maps/CST_graph.json ← SEED_MAP
 *
 * Safety: Uses batch writes (max 500 docs per batch).
 * Existing documents are OVERWRITTEN (merge: false).
 * ============================================================
 */

'use strict';

// Force live mode so firebase.js initialises the SDK
process.env.DEMO_MODE = 'false';
require('dotenv').config();

const { db, storage }         = require('../src/config/firebase');
const { SEED_ROOMS, SEED_BUILDINGS } = require('../src/data/seedRooms');
const { SEED_FINGERPRINTS }   = require('../src/data/seedFingerprints');
const { SEED_MAP }            = require('../src/data/seedMap');
const logger                  = require('../src/utils/logger');

const BATCH_SIZE = 400; // Firestore max is 500; stay under for safety

async function writeBatch(collectionName, documents) {
  logger.info(`Writing ${documents.length} docs to '${collectionName}'...`);

  for (let i = 0; i < documents.length; i += BATCH_SIZE) {
    const chunk = documents.slice(i, i + BATCH_SIZE);
    const batch = db.batch();

    for (const doc of chunk) {
      const ref = db.collection(collectionName).doc(doc.id);
      batch.set(ref, doc, { merge: false });
    }

    await batch.commit();
    logger.info(`  ✓ Committed ${chunk.length} docs (offset ${i})`);
  }
}

async function uploadMapJson() {
  logger.info('Uploading corridor graph to Firebase Storage...');
  const bucket   = storage.bucket();
  const filePath = `maps/CST_graph.json`;
  const file     = bucket.file(filePath);

  await file.save(JSON.stringify(SEED_MAP, null, 2), {
    contentType : 'application/json',
    metadata    : { cacheControl: 'public, max-age=3600' },
  });
  logger.info(`  ✓ Uploaded ${filePath}`);
}

async function main() {
  try {
    logger.info('═══════════════════════════════════════════');
    logger.info(' URNAV — Firebase Seed Script');
    logger.info('═══════════════════════════════════════════');

    await writeBatch('buildings',    SEED_BUILDINGS);
    await writeBatch('rooms',        SEED_ROOMS.map(enrichRoom));
    await writeBatch('fingerprints', SEED_FINGERPRINTS);
    await uploadMapJson();

    logger.info('');
    logger.info('✅  All seed data uploaded successfully.');
    logger.info('   Set DEMO_MODE=false in .env to switch to live mode.');
    logger.info('═══════════════════════════════════════════');
    process.exit(0);
  } catch (err) {
    logger.error('Seed script failed:', err);
    process.exit(1);
  }
}

/**
 * Add a lowercase name field to each room for Firestore prefix search.
 */
function enrichRoom(room) {
  return { ...room, name_lower: room.name.toLowerCase() };
}

main();
