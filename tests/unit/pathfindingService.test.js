/**
 * URNAV Backend — tests/unit/pathfindingService.test.js
 */

'use strict';

process.env.DEMO_MODE = 'true';

const pathfinding = require('../../src/services/navigation/pathfindingService');

let graph;

beforeAll(async () => {
  pathfinding.clearCache();
  graph = await pathfinding.loadMap('CST');
});

describe('pathfindingService — demo mode', () => {
  test('loadMap returns nodes and adjacency list', () => {
    expect(Array.isArray(graph.nodes)).toBe(true);
    expect(graph.nodes.length).toBeGreaterThan(0);
    expect(typeof graph.adjList).toBe('object');
  });

  test('computeRoute: entry to room_101 returns ordered waypoints', () => {
    const route = pathfinding.computeRoute('entry', 'room_101', graph);
    expect(Array.isArray(route)).toBe(true);
    expect(route.length).toBeGreaterThanOrEqual(2);
    expect(route[0].id).toBe('entry');
    expect(route[route.length - 1].id).toBe('room_101');
  });

  test('computeRoute: cross-floor route uses a vertical connection (stairs or lift)', () => {
    const route = pathfinding.computeRoute('entry', 'room_201', graph);
    const ids = route.map((n) => n.id);
    // A* picks the cheapest path — may use stairs OR lift depending on weights.
    // Either way the route must cross floors, so it must contain a stair/lift node.
    const hasVertical =
      ids.includes('stairs_1a') || ids.includes('stairs_2a') ||
      ids.includes('lift_1')    || ids.includes('lift_2');
    expect(hasVertical).toBe(true);
    // Confirm the route does reach floor 2
    expect(route.some((n) => n.floor === 2)).toBe(true);
  });

  test('computeRoute: same start and dest returns single-node array', () => {
    const route = pathfinding.computeRoute('entry', 'entry', graph);
    expect(route.length).toBe(1);
    expect(route[0].id).toBe('entry');
  });

  test('computeRoute: throws on unknown node ID', () => {
    expect(() => pathfinding.computeRoute('entry', 'NONEXISTENT', graph)).toThrow();
  });

  test('findNearestNode returns node on correct floor', () => {
    const node = pathfinding.findNearestNode(5, 4, 1, graph);
    expect(node.floor).toBe(1);
  });

  test('findNearestNode snaps to closest node', () => {
    // (5, 4, floor 1) is very close to c_1_1 (5, 4, floor 1)
    const node = pathfinding.findNearestNode(5, 4, 1, graph);
    expect(node.id).toBe('c_1_1');
  });

  test('route from room_201 back to entry is reachable (bidirectional)', () => {
    const route = pathfinding.computeRoute('room_201', 'entry', graph);
    expect(route[0].id).toBe('room_201');
    expect(route[route.length - 1].id).toBe('entry');
  });
});
