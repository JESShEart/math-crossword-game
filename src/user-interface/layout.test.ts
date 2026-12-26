import {describe, expect, test} from 'vitest';
import {layoutTable, nearest} from './layout';

describe('layoutTable', () => {
  test.each([
    [320, 500], [390, 740], [768, 960], [1280, 660], [1440, 840], [2560, 1300], [844, 334], [667, 320],
  ])('fits a %i×%i table with nothing overlapping', (width, height) => {
    const {board, rack, actions, slots, slotSize, cell} = layoutTable(width, height);
    for (const box of [board, rack, actions]) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 0.01);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 0.01);
    }
    expect(rack.x >= board.x + board.width || rack.y >= board.y + board.height).toBe(true);
    expect(actions.y).toBeGreaterThanOrEqual(rack.y + rack.height);
    expect(slots.every((s) => s.x - slotSize / 2 >= rack.x && s.x + slotSize / 2 <= rack.x + rack.width)).toBe(true);
    expect(cell).toBeGreaterThanOrEqual(36);
  });
});

test('nearest finds the closest point within reach', () => {
  const points = [{x: 0, y: 0}, {x: 10, y: 0}];
  expect(nearest(points, {x: 7, y: 0}, 8)).toBe(1);
  expect(nearest(points, {x: 30, y: 0}, 8)).toBeUndefined();
});
