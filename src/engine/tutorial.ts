/** The tutorial: one fixed board, mostly filled in, and what to say at each step. */
import {lineStates} from './board';
import {Fruits} from './fruit';
import {gameReducer, IGame, liveFruits, newGame} from './game';
import {IPuzzle} from './generator';

/** A tier 1 board, picked because its sums are easy and one of them needs × before +. */
export const TUTORIAL_PUZZLE: IPuzzle = {
  tier: 0,
  seed: 0,
  givens: [
    [null, 10, 7, 9], // 6 + 10 − 7 = 9
    [2, 3, 2, null], //  2 + 3 × 2 = 8
    [1, null, 1, 2], //  1 × 3 − 1 = 2
    [null, 4, null, 5], // 5 = 4 − 4 + 5
  ],
  mods: Array.from({length: 4}, () => [null, null, null, null]),
  rowOps: [['+', '-', '='], ['+', '*', '='], ['*', '-', '='], ['=', '-', '+']],
  colOps: [['=', '-', '+'], ['=', '+', '+'], ['=', '+', '+'], ['=', '/', '+']],
  parens: [],
  blanks: [[0, 0], [1, 3], [2, 1], [3, 0], [3, 2]],
  tiles: [3, 4, 5, 6, 8],
};

/** The wrong guess squashes the cherries, and the orange on the last blank is still there to win. */
export const TUTORIAL_FRUITS: Fruits = [null, null, 'cherries', null, 'orange'];

export interface ILessonCard {
  readonly title: string;
  /** Drawn above the text: the marker of a line that is clean, wrong, or right but no longer clean, or the lost orange. */
  readonly picture?: 'clean' | 'bad' | 'mended' | 'squashed';
  /** Has a line to itself, so it never wraps. Keep math out of the text, where it could. */
  readonly math?: string;
  readonly text: string;
  /** Offers to go back to the last two tiles, as well as to keep going. */
  readonly retry?: boolean;
}

export interface ILesson {
  /** Kept at the bottom while the player does it. Keep it short: it has to fit two lines on a small phone. */
  readonly note: string;
  /** Read first, one after another in the middle of the screen. No two have the same title. Left out when the note is enough. */
  readonly cards?: readonly ILessonCard[];
  /** The only tile that can be moved, and the only blank it can go on. Left out when the player is on their own. */
  readonly move?: {readonly tile: number; readonly blank: number};
}

/** The guided moves, in order. The third is wrong on purpose, and the fourth mends it. */
const GUIDED: readonly ILesson[] = [
  {
    cards: [
      {
        title: 'Make the math work',
        math: '6 + 10 − 7 = 9',
        text: 'Every row and column has to be true. A 6 finishes the top row.',
      },
    ],
    note: 'Drag the 6 to the glowing square.',
    move: {tile: 3, blank: 0},
  },
  {
    cards: [
      {
        title: 'Order of operations',
        math: '2 + 3 × 2 = 2 + 6 = 8',
        // the spaces inside each pair don't break
        text: 'Do ×\u00a0and\u00a0÷ before +\u00a0and\u00a0−. When they rank the same, go left to right, or top to bottom in a column.',
      },
    ],
    note: 'Drag the 8 to the glowing square.',
    move: {tile: 4, blank: 1},
  },
  {
    cards: [
      {
        title: 'Gold stars',
        picture: 'clean',
        text: 'You’ve earned some! A gold star means a row or column is clean: it’s right, and it was never wrong.',
      },
      {
        title: 'Now make a mistake',
        text: 'Let’s see what a wrong tile does. The 5 doesn’t belong in the next square, but put it there anyway.',
      },
    ],
    note: 'Drag the 5 to the glowing square. It’s wrong on purpose.',
    move: {tile: 2, blank: 2},
  },
  {
    cards: [
      {
        title: 'Red means wrong',
        picture: 'bad',
        math: '1 × 5 − 1 = 4, not 2',
        text: 'This row and column aren’t clean any more, and the cherries got squashed. A 3 will fix the math.',
      },
    ],
    note: 'Drag the 3 onto the 5 to swap them.',
    move: {tile: 0, blank: 2},
  },
];

/** After the guided moves, the player finishes the board alone. */
const ON_YOUR_OWN: ILesson = {
  cards: [
    {
      title: 'Fixed!',
      picture: 'mended',
      text: 'A plain check means it’s right, but not clean. Clean rows and columns score best and save the fruit, '
        + 'so take your time with the last two tiles.',
    },
  ],
  note: 'Place the last two tiles on your own.',
};

/** The player was on their own, and lost the orange. */
const ORANGE_LOST: readonly ILessonCard[] = [{
  title: 'There goes the orange!',
  picture: 'squashed',
  text: 'Its row or column went wrong. In a real run it would be gone for good, but this is just practice. Try those two again?',
  retry: true,
}];

/** The board as it was with two tiles left, orange and all. Only the tutorial can go back like this: a real board stays spoiled. */
export const retryLastTiles = (): IGame => GUIDED.reduce<IGame>(
  (game, {move}) => (move ? gameReducer(game, {type: 'place', ...move}) : game), newGame(TUTORIAL_PUZZLE, 0, TUTORIAL_FRUITS),
);

/** What to tell the player now. Each guided move adds one to the history, and there is no undo here, so that counts the steps. */
export function tutorialLesson(game: IGame): ILesson {
  const {puzzle, placement, history} = game;
  const guided = GUIDED[history.length];
  if (guided) { return guided; }
  const states = lineStates(puzzle, placement);
  if (states.every((state) => state === 'ok')) { return {note: 'Every row and column is correct!'}; }
  const cards = liveFruits(game).some(Boolean) ? undefined : ORANGE_LOST;
  if (states.includes('bad')) { return {cards, note: 'Not quite. Move or swap your tiles until nothing is red.'}; }
  if (history.length === GUIDED.length) { return ON_YOUR_OWN; }
  if (cards) { return {cards, note: 'Finish the board. Every row and column has to be right.'}; }
  return {note: 'Win the orange by keeping its row and column clean.'};
}
