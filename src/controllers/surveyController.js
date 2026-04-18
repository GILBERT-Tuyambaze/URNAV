/**
 * URNAV Backend — src/controllers/surveyController.js
 * Admin-only Wi-Fi survey session management.
 * All routes protected by requireAdmin middleware.
 */
'use strict';

const surveyService = require('../services/data/surveyService');

async function createSession(req, res, next) {
  try {
    const { buildingId, floor } = req.body;
    const session = await surveyService.createSession({
      buildingId,
      floor       : Number(floor),
      surveyorId  : req.adminUid,
    });
    res.status(201).json({ session });
  } catch (err) { next(err); }
}

async function saveFingerprint(req, res, next) {
  try {
    const fp = await surveyService.saveFingerprint(req.body.sessionId, req.body);
    res.status(201).json({ fingerprint: fp });
  } catch (err) { next(err); }
}

async function closeSession(req, res, next) {
  try {
    const session = await surveyService.closeSession(req.params.sessionId);
    res.json({ session });
  } catch (err) { next(err); }
}

async function getSession(req, res, next) {
  try {
    const session = await surveyService.getSession(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json({ session });
  } catch (err) { next(err); }
}

async function exportSession(req, res, next) {
  try {
    const fingerprints = await surveyService.exportSession(req.params.sessionId);
    res.json({ fingerprints, count: fingerprints.length });
  } catch (err) { next(err); }
}

module.exports = { createSession, saveFingerprint, closeSession, getSession, exportSession };
