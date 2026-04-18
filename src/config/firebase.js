/**
 * URNAV Backend — src/config/firebase.js
 * ============================================================
 * Single Firebase Admin SDK initialisation.
 * All other modules import `db` and `storage` from here —
 * never re-initialise firebase-admin in another file.
 *
 * In DEMO_MODE the exports are null-safe stubs so that service
 * files can import this without crashing when no credentials
 * are configured.
 * ============================================================
 */

'use strict';

const admin = require('firebase-admin');
const logger = require('../utils/logger');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let db      = null;
let storage = null;
let auth    = null;

if (!DEMO_MODE) {
  // Build the service account object from individual env vars
  // (avoids committing a JSON key file to version control).
  const serviceAccount = {
    type                        : 'service_account',
    project_id                  : process.env.FIREBASE_PROJECT_ID,
    client_email                : process.env.FIREBASE_CLIENT_EMAIL,
    // dotenv stores \n as literal backslash-n — replace with real newlines
    private_key                 : (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };

  // Prevent double-init when nodemon hot-reloads
  if (!admin.apps.length) {
    admin.initializeApp({
      credential     : admin.credential.cert(serviceAccount),
      storageBucket  : process.env.FIREBASE_STORAGE_BUCKET,
    });
    logger.info('[Firebase] Admin SDK initialised (LIVE mode)');
  }

  db      = admin.firestore();
  storage = admin.storage();
  auth    = admin.auth();
} else {
  logger.info('[Firebase] Skipped SDK init — running in DEMO MODE (seed data)');
}

module.exports = { db, storage, auth, admin };
