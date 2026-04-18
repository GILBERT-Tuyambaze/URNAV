/**
 * URNAV Backend — src/controllers/mapsController.js
 * Serves the corridor graph and floor plan metadata.
 * In DEMO mode returns seed data; in LIVE mode serves from Firebase Storage.
 */
'use strict';

const pathfindingService = require('../services/navigation/pathfindingService');
const { SEED_MAP }       = require('../data/seedMap');
const constants          = require('../utils/constants');

/** GET /maps/:buildingId/graph  — full corridor graph JSON */
async function getGraph(req, res, next) {
  try {
    const { buildingId } = req.params;
    const graph = await pathfindingService.loadMap(buildingId);
    res.json({
      buildingId,
      nodes     : graph.nodes,
      // Return edges reconstructed from adjacency list (deduplicated)
      demoMode  : constants.DEMO_MODE,
    });
  } catch (err) { next(err); }
}

/** GET /maps/:buildingId/floors  — list of available floors */
async function getFloors(req, res, next) {
  try {
    const { buildingId } = req.params;
    const graph = await pathfindingService.loadMap(buildingId);
    const floors = [...new Set(graph.nodes.map((n) => n.floor))].sort();
    res.json({ buildingId, floors });
  } catch (err) { next(err); }
}

module.exports = { getGraph, getFloors };
