// src/routes/buildings.js
'use strict';
const router = require('express').Router();
const ctrl   = require('../controllers/buildingsController');
router.get('/',    ctrl.listBuildings);
router.get('/:id', ctrl.getBuildingById);
module.exports = router;
