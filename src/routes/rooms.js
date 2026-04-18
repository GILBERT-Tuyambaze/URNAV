/**
 * URNAV Backend — src/routes/rooms.js
 * Base path: /api/v1/rooms
 *
 * GET  /            — list all rooms (?building=CST)
 * GET  /search      — search rooms (?q=lab&building=CST)
 * GET  /:id         — get room by ID
 */
'use strict';

const router = require('express').Router();
const ctrl   = require('../controllers/roomsController');
const v      = require('../validators');

router.get('/search', [...v.roomSearchQuery, v.validate], ctrl.searchRooms);
router.get('/',                                            ctrl.listRooms);
router.get('/:id',                                         ctrl.getRoomById);

module.exports = router;
