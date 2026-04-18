/**
 * URNAV Backend — src/controllers/roomsController.js
 * Handles room search and retrieval.
 */
'use strict';

const roomService = require('../services/data/roomService');

async function searchRooms(req, res, next) {
  try {
    const { q, building } = req.query;
    const rooms = await roomService.searchRooms(q, building || null);
    res.json({ rooms, count: rooms.length });
  } catch (err) { next(err); }
}

async function listRooms(req, res, next) {
  try {
    const { building } = req.query;
    const rooms = await roomService.listRooms(building || null);
    res.json({ rooms, count: rooms.length });
  } catch (err) { next(err); }
}

async function getRoomById(req, res, next) {
  try {
    const room = await roomService.getRoomById(req.params.id);
    if (!room) return res.status(404).json({ error: `Room '${req.params.id}' not found` });
    res.json({ room });
  } catch (err) { next(err); }
}

module.exports = { searchRooms, listRooms, getRoomById };
