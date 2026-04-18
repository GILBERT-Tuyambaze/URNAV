/**
 * URNAV Backend — src/controllers/buildingsController.js
 */
'use strict';

const buildingService = require('../services/data/buildingService');

async function listBuildings(req, res, next) {
  try {
    const buildings = await buildingService.listBuildings();
    res.json({ buildings, count: buildings.length });
  } catch (err) { next(err); }
}

async function getBuildingById(req, res, next) {
  try {
    const building = await buildingService.getBuildingById(req.params.id);
    if (!building) return res.status(404).json({ error: `Building '${req.params.id}' not found` });
    res.json({ building });
  } catch (err) { next(err); }
}

module.exports = { listBuildings, getBuildingById };
