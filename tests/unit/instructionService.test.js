/**
 * URNAV Backend — tests/unit/instructionService.test.js
 */

'use strict';

const { generateInstructions } = require('../../src/services/navigation/instructionService');

// Minimal node shape for testing
const n = (id, x, y, floor, type = 'corridor', label = id) => ({ id, x, y, floor, type, label });

describe('generateInstructions', () => {
  test('empty input → empty array', () => {
    expect(generateInstructions([])).toEqual([]);
  });

  test('single waypoint → arrival instruction', () => {
    const result = generateInstructions([n('room_201', 2, 6, 2, 'room', 'Room 201')]);
    expect(result.length).toBe(1);
    expect(result[0].direction).toBe('arrival');
    expect(result[0].text).toMatch(/Room 201/);
  });

  test('straight corridor → arrival only (no intermediate turn)', () => {
    // Three collinear north-bound nodes
    const wps = [n('a', 5, 0, 1), n('b', 5, 3, 1), n('c', 5, 6, 1)];
    const result = generateInstructions(wps);
    // Should only have an arrival — no turn instruction for straight paths
    expect(result.every((i) => i.direction === 'arrival' || i.direction === 'straight')).toBe(true);
  });

  test('right-angle turn emits turn-right instruction', () => {
    // Go north then east → right turn
    const wps = [n('a', 0, 0, 1), n('b', 0, 5, 1), n('c', 5, 5, 1)];
    const result = generateInstructions(wps);
    const turnInstr = result.find((i) => i.direction === 'right');
    expect(turnInstr).toBeDefined();
    expect(turnInstr.text).toMatch(/turn right/i);
  });

  test('left turn emits turn-left instruction', () => {
    // Go north then west → left turn
    const wps = [n('a', 5, 0, 1), n('b', 5, 5, 1), n('c', 0, 5, 1)];
    const result = generateInstructions(wps);
    const leftInstr = result.find((i) => i.direction === 'left');
    expect(leftInstr).toBeDefined();
  });

  test('floor change emits stairs instruction', () => {
    const wps = [
      n('c_1', 9, 6, 1, 'corridor'),
      n('s1',  9, 6, 1, 'stairs', 'Staircase A — Floor 1'),
      n('s2',  9, 6, 2, 'stairs', 'Staircase A — Floor 2'),
      n('c_2', 7, 6, 2, 'corridor'),
    ];
    const result = generateInstructions(wps);
    const floorChange = result.find((i) => i.direction === 'up' || i.direction === 'down');
    expect(floorChange).toBeDefined();
    expect(floorChange.text).toMatch(/stairs/i);
    expect(floorChange.text).toMatch(/Floor 2/);
  });

  test('distanceM values are non-negative numbers', () => {
    const wps = [n('a', 0, 0, 1), n('b', 3, 0, 1), n('c', 3, 4, 1)];
    const result = generateInstructions(wps);
    for (const instr of result) {
      expect(typeof instr.distanceM).toBe('number');
      expect(instr.distanceM).toBeGreaterThanOrEqual(0);
    }
  });

  test('all instructions have required fields', () => {
    const wps = [n('a', 0, 0, 1), n('b', 5, 0, 1), n('c', 5, 5, 1)];
    const result = generateInstructions(wps);
    for (const instr of result) {
      expect(instr).toHaveProperty('text');
      expect(instr).toHaveProperty('direction');
      expect(instr).toHaveProperty('distanceM');
      expect(instr).toHaveProperty('nodeId');
      expect(instr).toHaveProperty('floor');
    }
  });
});
