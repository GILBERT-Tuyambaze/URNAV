/**
 * URNAV Backend — src/services/navigation/pathfindingService.js
 * ============================================================
 * A* pathfinding on the indoor corridor graph.
 *
 * The corridor graph is a weighted undirected graph where:
 *   Nodes  = room doorways, corridor junctions, stairs, lifts
 *   Edges  = walkable segments with distance weights (metres)
 *   Stairs/lift edges carry an extra penalty to avoid
 *   unnecessary floor changes (STAIRCASE_FLOOR_PENALTY_M).
 *
 * The graph is loaded from Firebase Storage in LIVE mode, or
 * from seedMap.js in DEMO mode.  It is cached in memory after
 * first load to avoid repeated storage reads.
 *
 * Heuristic: 2D Euclidean distance to destination node,
 * ignoring floor (admissible — never overestimates).
 *
 * Public API:
 *   loadMap(buildingId)                          → Promise<GraphData>
 *   computeRoute(startNodeId, destNodeId, graph) → waypoint[]
 *   findNearestNode(x, y, floor, graph)          → node
 * ============================================================
 */

'use strict';

const { storage }       = require('../../config/firebase');
const { SEED_MAP }      = require('../../data/seedMap');
const { euclidean2D }   = require('../../utils/distance');
const constants         = require('../../utils/constants');
const logger            = require('../../utils/logger');

// In-memory map cache: { [buildingId]: processedGraph }
const _mapCache = {};

/**
 * Load the corridor graph for a building.
 * Processes raw node/edge arrays into adjacency-list format for O(1) edge lookup.
 *
 * @param {string} buildingId
 * @returns {Promise<ProcessedGraph>}
 */
async function loadMap(buildingId = 'CST') {
  if (_mapCache[buildingId]) return _mapCache[buildingId];

  let raw;

  if (constants.DEMO_MODE) {
    raw = SEED_MAP;
    logger.info(`[Pathfinding] DEMO — loaded seed map for '${buildingId}'`);
  } else {
    // LIVE: download JSON from Firebase Storage
    const bucket   = storage.bucket();
    const filePath = `${constants.STORAGE.MAPS_PREFIX}${buildingId}_graph.json`;
    const file     = bucket.file(filePath);
    const [contents] = await file.download();
    raw = JSON.parse(contents.toString());
    logger.info(`[Pathfinding] LIVE — loaded map '${filePath}'`);
  }

  _mapCache[buildingId] = _processGraph(raw);
  return _mapCache[buildingId];
}

/**
 * Compute the shortest route from startNodeId to destNodeId using A*.
 *
 * @param {string}         startNodeId
 * @param {string}         destNodeId
 * @param {ProcessedGraph} graph        result of loadMap()
 * @returns {Node[]} ordered array of waypoint nodes (start → dest)
 * @throws {Error} if either node is not found or no path exists
 */
function computeRoute(startNodeId, destNodeId, graph) {
  if (!graph.nodeMap[startNodeId]) throw new Error(`Start node '${startNodeId}' not found in graph`);
  if (!graph.nodeMap[destNodeId])  throw new Error(`Destination node '${destNodeId}' not found in graph`);
  if (startNodeId === destNodeId)  return [graph.nodeMap[startNodeId]];

  const dest = graph.nodeMap[destNodeId];

  // Euclidean-distance heuristic (admissible — ignores floor height)
  const h = (nodeId) => {
    const n = graph.nodeMap[nodeId];
    return euclidean2D(n, dest);
  };

  const openSet  = new Set([startNodeId]);
  const cameFrom = {};                         // nodeId → nodeId
  const gScore   = { [startNodeId]: 0 };       // cost from start
  const fScore   = { [startNodeId]: h(startNodeId) }; // g + h

  while (openSet.size > 0) {
    // Pick node with lowest fScore
    const current = [...openSet].reduce((a, b) =>
      (fScore[a] ?? Infinity) < (fScore[b] ?? Infinity) ? a : b,
    );

    if (current === destNodeId) {
      const path = _reconstructPath(cameFrom, current);
      logger.debug(`[Pathfinding] Route found: ${path.map((n) => n.id).join(' → ')}`);
      return path.map((id) => graph.nodeMap[id]);
    }

    openSet.delete(current);

    for (const { to, weight } of (graph.adjList[current] || [])) {
      const tentativeG = (gScore[current] ?? Infinity) + weight;

      if (tentativeG < (gScore[to] ?? Infinity)) {
        cameFrom[to]  = current;
        gScore[to]    = tentativeG;
        fScore[to]    = tentativeG + h(to);
        openSet.add(to);
      }
    }
  }

  throw new Error(`No route found from '${startNodeId}' to '${destNodeId}'`);
}

/**
 * Snap an (x, y, floor) position to the nearest graph node
 * on the same floor.  Used to establish the starting node when
 * the user's position isn't already on a known node.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} floor
 * @param {ProcessedGraph} graph
 * @returns {Node}
 */
function findNearestNode(x, y, floor, graph) {
  const sameFloor = graph.nodes.filter((n) => n.floor === floor);
  if (sameFloor.length === 0) {
    // Fallback: search all floors
    return graph.nodes.reduce((best, n) =>
      euclidean2D({ x, y }, n) < euclidean2D({ x, y }, best) ? n : best,
    );
  }

  return sameFloor.reduce((best, n) =>
    euclidean2D({ x, y }, n) < euclidean2D({ x, y }, best) ? n : best,
  );
}

/**
 * Clear the map cache (for testing).
 */
function clearCache() {
  Object.keys(_mapCache).forEach((k) => delete _mapCache[k]);
}

// ── Private helpers ──────────────────────────────────────────

/**
 * Convert raw { nodes[], edges[] } into an adjacency-list graph
 * with a nodeMap for O(1) lookup.  Edges are made bidirectional.
 */
function _processGraph(raw) {
  const nodeMap  = {};
  const adjList  = {};

  for (const node of raw.nodes) {
    nodeMap[node.id] = node;
    adjList[node.id] = [];
  }

  for (const edge of raw.edges) {
    adjList[edge.from].push({ to: edge.to,   weight: edge.weight });
    adjList[edge.to].push  ({ to: edge.from, weight: edge.weight }); // bidirectional
  }

  return { nodes: raw.nodes, nodeMap, adjList, buildingId: raw.buildingId };
}

/**
 * Trace back through cameFrom to build the ordered path.
 * Returns an array of node IDs (not objects).
 */
function _reconstructPath(cameFrom, current) {
  const path = [current];
  while (cameFrom[current]) {
    current = cameFrom[current];
    path.unshift(current);
  }
  return path;
}

module.exports = { loadMap, computeRoute, findNearestNode, clearCache };
