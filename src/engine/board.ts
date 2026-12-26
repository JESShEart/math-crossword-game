import {applyMod, checkLine, LineState} from './equation';
import {givenValue, IPuzzle} from './generator';

/** For each blank, the id of the tile on it, or null. */
export type Placement = readonly (number | null)[];

/** Lines 0 to 3 are the rows, and 4 to 7 the columns. */
export const LINE_COUNT = 8;

export const emptyPlacement = (puzzle: IPuzzle): Placement => puzzle.blanks.map(() => null);

/** The row line and the column line through a blank. */
export const linesOf = (puzzle: IPuzzle, blank: number): [number, number] => [puzzle.blanks[blank][0], 4 + puzzle.blanks[blank][1]];

/**
 * The state of all 8 lines. It judges equations, never tiles: a line is 'bad' only when all its
 * numbers are there and it isn't true.
 */
export function lineStates(puzzle: IPuzzle, placement: Placement): LineState[] {
  const values = puzzle.givens.map((row, i) => row.map((_, j) => givenValue(puzzle, i, j)));
  placement.forEach((tile, blank) => {
    if (tile === null) { return; }
    const [i, j] = puzzle.blanks[blank];
    values[i][j] = applyMod(puzzle.mods[i][j], puzzle.tiles[tile]);
  });
  return [
    ...puzzle.rowOps.map((ops, i) => checkLine(values[i], ops)),
    ...puzzle.colOps.map((ops, j) => checkLine(values.map((row) => row[j]), ops)),
  ];
}

/** Any arrangement that makes all 8 lines true wins, whether or not it's the one the board was made with. */
export const isSolved = (puzzle: IPuzzle, placement: Placement): boolean => (
  lineStates(puzzle, placement).every((state) => state === 'ok')
);
