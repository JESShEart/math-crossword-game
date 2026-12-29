import {expect, test} from 'vitest';
import {makePuzzle} from '../engine/generator';
import {seededRandom} from '../engine/random';
import {Arrow, IPlace, moveCursor, nearestPlace} from './cursor';
import {layoutTable, squareCentre, tileSpot} from './layout';

const KEYS: readonly Arrow[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const rackPlace = (index: number, x: number, y = 500): IPlace => ({on: 'rack', index, at: {x, y}});
const boardPlace = (index: number, x: number, y: number): IPlace => ({on: 'board', index, at: {x, y}});

test('across keeps to the row, down takes the next row, and both stop at the edge', () => {
  const places = [boardPlace(0, 0, 0), boardPlace(1, 100, 100), boardPlace(2, 300, 0)];
  expect(moveCursor(places[0], 'ArrowRight', places, false)?.index).toBe(2);
  expect(moveCursor(places[0], 'ArrowDown', places, false)?.index).toBe(1);
  expect(moveCursor(places[0], 'ArrowUp', places, false)).toBeUndefined();
});

test('only down leads from the board to a rack below it, and up leads back', () => {
  const places = [boardPlace(0, 0, 0), rackPlace(0, 0), rackPlace(1, 100)];
  expect(moveCursor(places[0], 'ArrowRight', places, false)).toBeUndefined();
  expect(moveCursor(places[0], 'ArrowDown', places, false)).toBe(places[1]);
  expect(moveCursor(places[2], 'ArrowUp', places, false)).toBe(places[0]);
});

test('the nearest place is the one to the right on a tie', () => {
  const places = [rackPlace(0, 0), rackPlace(1, 100), rackPlace(2, 300)];
  expect(nearestPlace(places, {x: 50, y: 500})?.index).toBe(1);
  expect(nearestPlace(places, {x: 10, y: 500})?.index).toBe(0);
  expect(nearestPlace([], {x: 0, y: 0})).toBeUndefined();
});

test.each([['stacked', 1280, 800], ['sideways', 844, 390]])('the arrows reach every place from every other: %s', (_, width, height) => {
  const layout = layoutTable(width, height);
  for (let seed = 0; seed < 200; seed++) {
    const {blanks, mods} = makePuzzle(seed % 8, seed);
    const middle = ([i, j]: readonly [number, number]) => {
      const {x, y} = squareCentre(layout, i * 2, j * 2);
      const {dx, dy} = tileSpot(mods[i][j]);
      return {x: x + dx * layout.cell, y: y + dy * layout.cell};
    };
    const all: IPlace[] = [
      ...blanks.map((blank, index): IPlace => ({on: 'board', index, at: middle(blank)})),
      ...layout.slots.map((at, index): IPlace => ({on: 'rack', index, at})),
    ];
    // hinted squares and empty slots drop out, so leave some out at random
    const random = seededRandom(seed);
    const places = seed % 2 ? all : all.filter(() => random() < 0.6);
    for (const start of places) {
      const reached = new Set([start]);
      for (const place of reached) {
        for (const key of KEYS) {
          const next = moveCursor(place, key, places, layout.sideways);
          if (next) { reached.add(next); }
        }
      }
      expect(reached.size).toBe(places.length);
    }
  }
});
