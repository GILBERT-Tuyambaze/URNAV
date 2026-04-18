#!/usr/bin/env node
/**
 * URNAV Backend — scripts/exportFingerprints.js
 * ============================================================
 * Exports all fingerprints from Firestore to a local JSON file.
 * Useful as a backup after a real survey and for offline analysis.
 *
 * Usage:
 *   node scripts/exportFingerprints.js [buildingId] [outputFile]
 *
 * Examples:
 *   node scripts/exportFingerprints.js
 *   node scripts/exportFingerprints.js CST ./backups/CST_fingerprints.json
 * ============================================================
 */

'use strict';

process.env.DEMO_MODE = 'false';
require('dotenv').config();

const fs     = require('fs');
const path   = require('path');
const { db } = require('../src/config/firebase');
const logger = require('../src/utils/logger');

const buildingId  = process.argv[2] || 'CST';
const outputFile  = process.argv[3] || `./backups/${buildingId}_fingerprints_${Date.now()}.json`;

async function main() {
  logger.info(`Exporting fingerprints for building '${buildingId}'...`);

  const snap = await db.collection('fingerprints')
    .where('buildingId', '==', buildingId)
    .get();

  const fingerprints = snap.docs.map((d) => d.data());
  logger.info(`Found ${fingerprints.length} fingerprints.`);

  // Ensure output directory exists
  const dir = path.dirname(outputFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(outputFile, JSON.stringify(fingerprints, null, 2));
  logger.info(`✓ Exported to: ${outputFile}`);

  // Coverage summary
  const floors = [...new Set(fingerprints.map((f) => f.floor))].sort();
  for (const floor of floors) {
    const count = fingerprints.filter((f) => f.floor === floor).length;
    logger.info(`  Floor ${floor}: ${count} points`);
  }

  process.exit(0);
}

main().catch((err) => { logger.error(err); process.exit(1); });
