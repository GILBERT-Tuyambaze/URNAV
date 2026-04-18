/**
 * URNAV Backend — tests/integration/api.test.js
 * ============================================================
 * End-to-end API tests using supertest.
 * All tests run in DEMO_MODE=true — no Firebase required.
 * ============================================================
 */

'use strict';

process.env.DEMO_MODE  = 'true';
process.env.NODE_ENV   = 'test';
process.env.LOG_LEVEL  = 'error'; // suppress logs during tests

const request = require('supertest');
const app     = require('../../src/app');

// ── Health ───────────────────────────────────────────────────
describe('GET /api/v1/health', () => {
  test('liveness returns 200 ok', async () => {
    const res = await request(app).get('/api/v1/health/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('readiness returns demoMode=true', async () => {
    const res = await request(app).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.demoMode).toBe(true);
  });
});

// ── 404 ──────────────────────────────────────────────────────
describe('Unknown routes', () => {
  test('returns 404 JSON', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});

// ── Buildings ────────────────────────────────────────────────
describe('GET /api/v1/buildings', () => {
  test('lists seed buildings', async () => {
    const res = await request(app).get('/api/v1/buildings');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.buildings)).toBe(true);
    expect(res.body.buildings.length).toBeGreaterThan(0);
  });

  test('GET /api/v1/buildings/CST returns CST building', async () => {
    const res = await request(app).get('/api/v1/buildings/CST');
    expect(res.status).toBe(200);
    expect(res.body.building.id).toBe('CST');
  });

  test('unknown building returns 404', async () => {
    const res = await request(app).get('/api/v1/buildings/UNKNOWN');
    expect(res.status).toBe(404);
  });
});

// ── Rooms ─────────────────────────────────────────────────────
describe('GET /api/v1/rooms', () => {
  test('lists all seed rooms', async () => {
    const res = await request(app).get('/api/v1/rooms');
    expect(res.status).toBe(200);
    expect(res.body.rooms.length).toBeGreaterThan(0);
  });

  test('search by name fragment returns results', async () => {
    const res = await request(app).get('/api/v1/rooms/search?q=lab');
    expect(res.status).toBe(200);
    expect(res.body.rooms.length).toBeGreaterThan(0);
    expect(res.body.rooms[0].name.toLowerCase()).toMatch(/lab/);
  });

  test('search by room number', async () => {
    const res = await request(app).get('/api/v1/rooms/search?q=201');
    expect(res.status).toBe(200);
    expect(res.body.rooms.some((r) => r.number === '201')).toBe(true);
  });

  test('search without q returns 422', async () => {
    const res = await request(app).get('/api/v1/rooms/search');
    expect(res.status).toBe(422);
  });

  test('GET /rooms/:id returns room', async () => {
    const res = await request(app).get('/api/v1/rooms/R201');
    expect(res.status).toBe(200);
    expect(res.body.room.id).toBe('R201');
  });

  test('unknown room returns 404', async () => {
    const res = await request(app).get('/api/v1/rooms/NOPE');
    expect(res.status).toBe(404);
  });
});

// ── Maps ──────────────────────────────────────────────────────
describe('GET /api/v1/maps', () => {
  test('/CST/graph returns nodes', async () => {
    const res = await request(app).get('/api/v1/maps/CST/graph');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.nodes)).toBe(true);
    expect(res.body.nodes.length).toBeGreaterThan(0);
  });

  test('/CST/floors returns floor list', async () => {
    const res = await request(app).get('/api/v1/maps/CST/floors');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.floors)).toBe(true);
    expect(res.body.floors).toContain(1);
    expect(res.body.floors).toContain(2);
  });
});

// ── Fingerprints ─────────────────────────────────────────────
describe('Fingerprint endpoints', () => {
  test('POST /load returns count', async () => {
    const res = await request(app)
      .post('/api/v1/fingerprints/load')
      .send({ buildingId: 'CST' });
    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
  });

  test('GET /count returns count after load', async () => {
    const res = await request(app).get('/api/v1/fingerprints/count?building=CST');
    expect(res.status).toBe(200);
    expect(typeof res.body.count).toBe('number');
  });
});

// ── Navigation — full demo flow ───────────────────────────────
describe('Navigation API — demo end-to-end', () => {
  const SESSION_ID = 'test-session-001';

  test('POST /session/start creates session', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/session/start')
      .send({ sessionId: SESSION_ID, x: 5, y: 0, floor: 1 });
    expect(res.status).toBe(201);
    expect(res.body.sessionId).toBe(SESSION_ID);
  });

  test('POST /position/wifi returns fused position', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/position/wifi')
      .send({
        sessionId : SESSION_ID,
        liveScan  : {
          'AA:BB:CC:DD:EE:01': -48,
          'AA:BB:CC:DD:EE:02': -62,
          'AA:BB:CC:DD:EE:03': -79,
        },
        buildingId: 'CST',
      });
    expect(res.status).toBe(200);
    expect(res.body.position).toHaveProperty('x');
    expect(res.body.position).toHaveProperty('floor');
  });

  test('POST /position/step updates position', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/position/step')
      .send({ sessionId: SESSION_ID, dx: 0.5, dy: 0.3 });
    expect(res.status).toBe(200);
    expect(res.body.position).toHaveProperty('x');
  });

  test('GET /position/:sessionId returns current position', async () => {
    const res = await request(app).get(`/api/v1/navigation/position/${SESSION_ID}`);
    expect(res.status).toBe(200);
    // Floor may be 1 or 2 depending on which seed fingerprint the Wi-Fi fix matched —
    // we just assert it's a valid positive integer.
    expect(res.body.position.floor).toBeGreaterThanOrEqual(1);
  });

  test('POST /route computes A* route with instructions', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/route')
      .send({ startNodeId: 'entry', destNodeId: 'room_201', buildingId: 'CST' });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.waypoints)).toBe(true);
    expect(res.body.waypoints[0].id).toBe('entry');
    expect(res.body.waypoints[res.body.waypoints.length - 1].id).toBe('room_201');
    expect(Array.isArray(res.body.instructions)).toBe(true);
    expect(res.body.summary.totalDistanceM).toBeGreaterThan(0);
  });

  test('POST /route returns 422 on missing fields', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/route')
      .send({ startNodeId: 'entry' }); // missing destNodeId
    expect(res.status).toBe(422);
  });

  test('POST /nearest-node snaps position to graph', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/nearest-node')
      .send({ x: 5, y: 4, floor: 1, buildingId: 'CST' });
    expect(res.status).toBe(200);
    expect(res.body.node).toHaveProperty('id');
    expect(res.body.node.floor).toBe(1);
  });

  test('DELETE /session/:id ends session', async () => {
    const res = await request(app).delete(`/api/v1/navigation/session/${SESSION_ID}`);
    expect(res.status).toBe(200);
  });

  test('GET /position after session end returns 404', async () => {
    const res = await request(app).get(`/api/v1/navigation/position/${SESSION_ID}`);
    expect(res.status).toBe(404);
  });
});

// ── Survey — blocked in demo mode ────────────────────────────
describe('Survey routes — blocked in DEMO_MODE', () => {
  test('POST /survey/session returns 403', async () => {
    const res = await request(app)
      .post('/api/v1/survey/session')
      .send({ buildingId: 'CST', floor: 1 });
    expect(res.status).toBe(403);
  });
});
