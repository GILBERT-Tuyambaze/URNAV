/**
 * URNAV Backend — src/middleware/requireAdmin.js
 * ============================================================
 * Verifies that the incoming request includes a valid Firebase
 * ID token AND that the token's UID matches ADMIN_UID in .env.
 *
 * Usage:
 *   router.post('/survey/fingerprint', requireAdmin, controller)
 *
 * The mobile app sends the token in the Authorization header:
 *   Authorization: Bearer <firebase-id-token>
 *
 * In DEMO_MODE all admin routes are blocked — survey writes
 * are meaningless without a live Firebase database.
 * ============================================================
 */

'use strict';

const { auth }   = require('../config/firebase');
const constants  = require('../utils/constants');
const logger     = require('../utils/logger');

async function requireAdmin(req, res, next) {
  if (constants.DEMO_MODE) {
    return res.status(403).json({
      error: 'Admin routes are disabled in DEMO_MODE. Set DEMO_MODE=false in .env.',
    });
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer token in Authorization header.' });
  }

  const idToken = authHeader.split('Bearer ')[1];

  try {
    const decoded = await auth.verifyIdToken(idToken);

    if (decoded.uid !== constants.ADMIN_UID) {
      logger.warn(`[Auth] Non-admin UID attempted survey route: ${decoded.uid}`);
      return res.status(403).json({ error: 'Access denied — admin only.' });
    }

    req.adminUid = decoded.uid;
    next();
  } catch (err) {
    logger.warn(`[Auth] Token verification failed: ${err.message}`);
    return res.status(401).json({ error: 'Invalid or expired Firebase token.' });
  }
}

module.exports = requireAdmin;
