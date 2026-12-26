/** Every number that sets how the game feels or scores. Tune the game here. */

export interface ITier {
  /** The largest number on a tile. */
  readonly max: number;
  /** Boards use several numbers above this, so each tier feels harder than the last. */
  readonly big: number;
  /** Whether some squares have a power or a square root. */
  readonly powers: boolean;
  readonly name: string;
  /** Seconds a hint adds to the clock: about how long working out a tile takes. */
  readonly hintSeconds: number;
  /** What a run's XP is multiplied by, so harder tiers level up faster. */
  readonly xpWeight: number;
}

/** In unlock order. */
export const TIERS: readonly ITier[] = [
  {max: 10, big: 0, powers: false, name: 'Numbers to 10', hintSeconds: 30, xpWeight: 1},
  {max: 10, big: 0, powers: true, name: 'Numbers to 10, powers and roots', hintSeconds: 35, xpWeight: 1.3},
  {max: 25, big: 10, powers: false, name: 'Numbers to 25', hintSeconds: 40, xpWeight: 1.6},
  {max: 25, big: 10, powers: true, name: 'Numbers to 25, powers and roots', hintSeconds: 45, xpWeight: 2},
  {max: 50, big: 25, powers: false, name: 'Numbers to 50', hintSeconds: 50, xpWeight: 2.5},
  {max: 50, big: 25, powers: true, name: 'Numbers to 50, powers and roots', hintSeconds: 60, xpWeight: 3},
  {max: 99, big: 50, powers: false, name: 'Numbers to 99', hintSeconds: 75, xpWeight: 3.5},
  {max: 99, big: 50, powers: true, name: 'Numbers to 99, powers and roots', hintSeconds: 90, xpWeight: 4},
];

export interface IRunBoard {
  /** Hints allowed on this board. */
  readonly hints: number;
  /** What the whole board's score is multiplied by. */
  readonly multiplier: number;
  /** The bonus squares: what each multiplies its two equations' points by. No two share an equation, so 4 is the most that fit. */
  readonly bonuses: readonly number[];
  /** Whether one of its tiles is a mystery. */
  readonly mystery?: boolean;
}

/** The boards of a run, first to last. Each is richer than the one before, with less help. */
export const RUN_BOARDS: readonly IRunBoard[] = [
  {hints: 3, multiplier: 1, bonuses: [2]},
  {hints: 2, multiplier: 1.25, bonuses: [2, 2]},
  {hints: 1, multiplier: 1.5, bonuses: [2, 3]},
  {hints: 0, multiplier: 1.75, bonuses: [2, 2, 3]},
  {hints: 0, multiplier: 2, bonuses: [2, 2, 3, 3], mystery: true},
];

/** How many of a full run's 40 equations must be clean for each medal. Any finished run earns bronze. */
export const MEDAL_CLEAN = {gold: 36, silver: 28};

export const POINTS = {
  /** For each of the 8 equations. */
  equation: 50,
  /** Extra for each equation that was never shown invalid. */
  clean: 25,
  /** The time bonus for an instant finish. */
  timeMax: 400,
  /** After this many seconds the time bonus is half of timeMax. It keeps shrinking but never hits 0. */
  timeHalfSeconds: 180,
};

/** This many points are worth 1 XP, before the tier's weight. */
export const POINTS_PER_XP = 100;
/** The XP it takes to get from each level to the next, from level 1. Each of these levels unlocks a tier. */
export const LEVEL_XP: readonly number[] = [80, 210, 260, 480, 600, 960, 1120];
/** What every level after those takes. They unlock nothing. */
export const LATER_LEVEL_XP = 1120;
