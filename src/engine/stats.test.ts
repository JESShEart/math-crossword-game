import {expect, test} from 'vitest';
import {IScore} from './game';
import {clearBoard, startRun} from './run';
import {countBoard, newStats} from './stats';

const score = (cleanCount: number, fruits: IScore['fruits']): IScore => ({cleanCount, fruits, clean: 0, fruit: 0, time: 0, total: 100});

test('a solved board adds its fruit, won and squashed, and what it took', () => {
  const won = score(6, ['orange']);
  const run = clearBoard(startRun(0, 7, 1), won); // the second board has cherries and an orange
  const once = countBoard(newStats(), run, won, {seconds: 90, hintsUsed: 2});
  expect(once).toEqual({
    ...newStats(), fruits: {cherries: 0, orange: 1, grapes: 0, watermelon: 0},
    squashed: 1, boards: 1, cleanLines: 6, hints: 2, seconds: 90,
  });
  expect(countBoard(once, run, won, {seconds: 10, hintsUsed: 0})).toMatchObject({
    fruits: {orange: 2}, squashed: 2, boards: 2, cleanLines: 12, hints: 2, seconds: 100,
  });
});

test('only the last board of a run adds a medal', () => {
  const clean = score(8, []);
  const last = startRun(0, 7, 4);
  const results = [0, 1, 2, 3].map((board) => ({board, cleanCount: 8, points: 100}));
  const effort = {seconds: 1, hintsUsed: 0};
  expect(countBoard(newStats(), clearBoard({...last, results}, clean), clean, effort).medals).toEqual({bronze: 0, silver: 0, gold: 1});
  expect(countBoard(newStats(), clearBoard(startRun(0, 7), clean), clean, effort).medals).toEqual(newStats().medals);
});
