import {linesOf} from './board';
import {IPuzzle} from './generator';
import {seededRandom, shuffle} from './random';

/** For each blank, what it multiplies its two equations' points by. 1 on an ordinary blank. */
export type Bonuses = readonly number[];

/**
 * Picks which blanks get these multipliers. No two share a row or column, so an equation is only
 * ever multiplied once, and none sits on a square with a power or root, which has a mark already.
 * A board with too little room for them all gets as many as fit, the biggest first.
 */
export function pickBonuses(puzzle: IPuzzle, multipliers: readonly number[]): Bonuses {
  // its own random source, so changing the bonuses never changes the board a seed gives
  const random = seededRandom(puzzle.seed ^ 0x5eed);
  const open = shuffle(puzzle.blanks.map((_, blank) => blank), random).filter((blank) => {
    const [i, j] = puzzle.blanks[blank];
    return !puzzle.mods[i][j];
  });
  let best: number[] = [];
  const search = (chosen: number[], from: number) => {
    if (chosen.length > best.length) { best = chosen; }
    for (let k = from; k < open.length && best.length < multipliers.length; k++) {
      const taken = chosen.flatMap((blank) => linesOf(puzzle, blank));
      if (linesOf(puzzle, open[k]).some((line) => taken.includes(line))) { continue; }
      search([...chosen, open[k]], k + 1);
    }
  };
  search([], 0);
  const bonuses = puzzle.blanks.map(() => 1);
  [...multipliers].sort((a, b) => b - a).slice(0, best.length).forEach((multiplier, k) => { bonuses[best[k]] = multiplier; });
  return bonuses;
}
