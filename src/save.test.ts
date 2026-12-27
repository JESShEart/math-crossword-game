import {expect, test} from 'vitest';
import {newProfile} from './engine/profile';
import {clearBoard, nextBoard, startRun} from './engine/run';
import {IProgress, packRun, unpackLearned, unpackProfile, unpackRun} from './save';
import {fullRack, syncRack} from './user-interface/rack';

const score = {equations: 400, clean: 200, cleanCount: 8, bonus: 150, bonusSquares: [], time: 300, total: 1050};
const placement = [3, null, null, null, null, null, null, null];
const progress: IProgress = {
  placement, history: [placement.map(() => null)], pinned: [], spoiled: placement.map((_, line) => line === 2), hintsUsed: 1,
  rack: syncRack(fullRack(8), placement), seconds: 75,
};

test('a run comes back just as it was, on every board', () => {
  for (let run = startRun(3, 11), k = 0; k < 5; k++, run = nextBoard(clearBoard(run, score))) {
    expect(unpackRun(packRun({run, table: 4, progress}))).toEqual({run, table: 4, progress});
    if (k === 4) { break; }
  }
});

test('if the generator changes, the board starts again but cleared boards still count', () => {
  const run = nextBoard(clearBoard(startRun(3, 11), score));
  const saved = JSON.parse(packRun({run, table: 4, progress}));
  const session = unpackRun(JSON.stringify({...saved, tiles: [1, 2, 3]}));
  expect(session).toEqual({run, table: 4, progress: undefined});
  expect(session!.run.results).toHaveLength(1);
});

test('anything unreadable is ignored', () => {
  for (const text of [null, '', '{', '5', '{"tier":99,"board":0,"seed":1,"results":[]}', '{"tier":0}']) {
    expect(unpackRun(text)).toBeUndefined();
  }
  for (const text of [null, '{', '{"xp":"lots"}']) { expect(unpackProfile(text)).toEqual(newProfile()); }
  expect(unpackProfile('{"xp":90}').xp).toBe(90);
  for (const text of [null, '{', '5']) { expect(unpackLearned(text)).toEqual([]); }
  expect(unpackLearned('["powers"]')).toEqual(['powers']);
});
