/**
 * URNAV Backend — src/routes/maps.js
 * Base path: /api/v1/maps
 *
 * GET  /:buildingId/graph   — full corridor graph (nodes only)
 * GET  /:buildingId/floors  — list of floor numbers
 */
'use strict';

const router = require('express').Router();
const ctrl   = require('../controllers/mapsController');

router.get('/:buildingId/graph',  ctrl.getGraph);
router.get('/:buildingId/floors', ctrl.getFloors);

module.exports = router;
