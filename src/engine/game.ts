/** One board in play, as plain data and pure functions. */
import {emptyPlacement, isSolved, linesOf, lineStates, Placement} from './board';
import {Bonuses} from './bonus';
import {IPuzzle} from './generator';
import {IHint} from './hint';
import {POINTS} from './tuning';

export interface IGame {
  readonly puzzle: IPuzzle;
  readonly placement: Placement;
  /** Earlier placements, for undo. */
  readonly history: readonly Placement[];
  /** Blanks filled by a hint. Their tiles can't be moved. */
  readonly pinned: readonly number[];
  /** For each line, whether it has ever shown invalid. Nothing clears it, undo included. */
  readonly spoiled: readonly boolean[];
  readonly hintsUsed: number;
  readonly hintsAllowed: number;
  readonly bonuses: Bonuses;
}

export type GameAction =
  /** Put a tile on a blank. A tile already there swaps places with it. */
  | {readonly type: 'place'; readonly tile: number; readonly blank: number}
  /** Send one tile back to the rack. */
  | {readonly type: 'return'; readonly tile: number}
  | {readonly type: 'undo'}
  | {readonly type: 'recall'}
  /** A hint happens in two steps, so the screen can show clashing tiles leave before the new one lands. */
  | {readonly type: 'hintLift'; readonly hint: IHint}
  | {readonly type: 'hintPlace'; readonly hint: IHint};

export function newGame(puzzle: IPuzzle, hintsAllowed: number, bonuses: Bonuses = puzzle.blanks.map(() => 1)): IGame {
  return {
    puzzle, hintsAllowed, bonuses, placement: emptyPlacement(puzzle), history: [], pinned: [], hintsUsed: 0,
    spoiled: Array.from({length: 8}, () => false),
  };
}

function withPlacement(game: IGame, placement: Placement, history: readonly Placement[]): IGame {
  const states = lineStates(game.puzzle, placement);
  return {...game, placement, history, spoiled: game.spoiled.map((was, line) => was || states[line] === 'bad')};
}

const move = (game: IGame, placement: Placement) => withPlacement(game, placement, [...game.history, game.placement]);

export function gameReducer(game: IGame, action: GameAction): IGame {
  if (isSolved(game.puzzle, game.placement)) { return game; }
  const {placement, pinned} = game;
  switch (action.type) {
    case 'place': {
      const from = placement.indexOf(action.tile);
      if (from === action.blank || pinned.includes(action.blank) || pinned.includes(from)) { return game; }
      const next = [...placement];
      if (from >= 0) { next[from] = placement[action.blank]; }
      next[action.blank] = action.tile;
      return move(game, next);
    }
    case 'return': {
      const from = placement.indexOf(action.tile);
      if (from < 0 || pinned.includes(from)) { return game; }
      return move(game, placement.map((tile, blank) => (blank === from ? null : tile)));
    }
    case 'undo': {
      const before = game.history.at(-1);
      return before ? withPlacement(game, before, game.history.slice(0, -1)) : game;
    }
    case 'recall': {
      const next = placement.map((tile, blank) => (pinned.includes(blank) ? tile : null));
      return next.every((tile, blank) => tile === placement[blank]) ? game : move(game, next);
    }
    // a hint can't be undone, so it also clears the history
    case 'hintLift':
      return withPlacement(game, placement.map((tile, blank) => (action.hint.lift.includes(blank) ? null : tile)), []);
    case 'hintPlace': {
      const {blank, tile} = action.hint;
      const next = placement.map((old, k) => (k === blank ? tile : old));
      return {...withPlacement(game, next, []), pinned: [...pinned, blank], hintsUsed: game.hintsUsed + 1};
    }
  }
}

/** The bonuses still in play. One is lost for good, both ways, as soon as either of its equations is wrong. */
export const liveBonuses = (game: IGame): Bonuses => game.bonuses.map((multiplier, blank) => (
  linesOf(game.puzzle, blank).some((line) => game.spoiled[line]) ? 1 : multiplier
));

export interface IBonusSquare {
  readonly multiplier: number;
  /** What it adds if it's kept. */
  readonly points: number;
  readonly kept: boolean;
}

export interface IScore {
  readonly equations: number;
  readonly clean: number;
  readonly cleanCount: number;
  /** What the bonus squares added. */
  readonly bonus: number;
  /** Each bonus square the board had, and whether it was kept. */
  readonly bonusSquares: readonly IBonusSquare[];
  readonly time: number;
  readonly total: number;
}

/**
 * The score of a solved board. `seconds` includes what hints added. The time bonus shrinks forever
 * without reaching 0, so taking longer never costs points already earned, and a hint always costs something.
 */
export function scoreGame(game: IGame, seconds: number): IScore {
  const cleanCount = game.spoiled.filter((spoiled) => !spoiled).length;
  const equations = game.spoiled.length * POINTS.equation;
  const clean = cleanCount * POINTS.clean;
  const live = liveBonuses(game);
  const bonusSquares = game.bonuses
    // a bonus square multiplies all the points of the two equations through it
    .map((multiplier, blank) => ({
      multiplier, points: (multiplier - 1) * 2 * (POINTS.equation + POINTS.clean), kept: live[blank] > 1,
    }))
    .filter(({multiplier}) => multiplier > 1)
    .sort((a, b) => a.multiplier - b.multiplier);
  const bonus = bonusSquares.reduce((sum, {points, kept}) => sum + (kept ? points : 0), 0);
  const time = Math.ceil(POINTS.timeMax * POINTS.timeHalfSeconds / (POINTS.timeHalfSeconds + seconds));
  return {equations, clean, cleanCount, bonus, bonusSquares, time, total: equations + clean + bonus + time};
}
