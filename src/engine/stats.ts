/** Counts kept for fun, for the math book's sticker page. They earn nothing. */
import {IScore} from './game';
import {IRun, isCleared, Medal, runMedal} from './run';
import {Fruit} from './tuning';

export interface IStats {
  /** Won, of each fruit. */
  readonly fruits: Record<Fruit, number>;
  readonly squashed: number;
  readonly boards: number;
  readonly cleanLines: number;
  readonly hints: number;
  readonly medals: Record<Medal, number>;
  /** Spent on solved boards, without what hints added. */
  readonly seconds: number;
}

export const newStats = (): IStats => ({
  fruits: {cherries: 0, orange: 0, grapes: 0, watermelon: 0},
  squashed: 0, boards: 0, cleanLines: 0, hints: 0,
  medals: {bronze: 0, silver: 0, gold: 0},
  seconds: 0,
});

/** What a solved board took, besides its score. */
export interface IEffort {
  readonly seconds: number;
  readonly hintsUsed: number;
}

/** Adds the board that was just solved. The run must already have its result, since the last one also earns a medal. */
export function countBoard(stats: IStats, run: IRun, score: IScore, {seconds, hintsUsed}: IEffort): IStats {
  if (!isCleared(run)) { return stats; }
  const fruits = {...stats.fruits};
  score.fruits.forEach((fruit) => { fruits[fruit]++; });
  const medal = runMedal(run.results);
  return {
    fruits,
    squashed: stats.squashed + run.fruits.filter(Boolean).length - score.fruits.length,
    boards: stats.boards + 1,
    cleanLines: stats.cleanLines + score.cleanCount,
    hints: stats.hints + hintsUsed,
    medals: medal ? {...stats.medals, [medal]: stats.medals[medal] + 1} : stats.medals,
    seconds: stats.seconds + seconds,
  };
}
