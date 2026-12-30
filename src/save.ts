/** Keeps the profile and the run in play in localStorage, so closing the page loses nothing. */
import {IGame} from './engine/game';
import {IProfile, newProfile} from './engine/profile';
import {IResult, IRun, makeRunBoard} from './engine/run';
import {IStats, newStats} from './engine/stats';
import {RUN_BOARDS, TIERS} from './engine/tuning';
import {IRack} from './user-interface/rack';

// v2: the scoring changed, so everyone started again. What the first version saved is left alone, unread.
const PROFILE_KEY = 'cross-my-math/v2/profile';
const RUN_KEY = 'cross-my-math/v2/run';
const LEARNED_KEY = 'cross-my-math/v2/learned';
const STATS_KEY = 'cross-my-math/v2/stats';
const DEV_OPEN_KEY = 'cross-my-math/dev-open';

/** What the game explains once. */
export type Lesson = 'tutorial' | 'powers' | 'parens' | 'mystery';

/** How far a board has got. The rest of it is rebuilt from the run's tier, seed and place. */
export interface IProgress extends Pick<IGame, 'placement' | 'history' | 'pinned' | 'spoiled' | 'hintsUsed'> {
  readonly rack: IRack;
  /** On the clock, without what hints added. */
  readonly seconds: number;
}

export interface ISession {
  readonly run: IRun;
  /** The table top, an index into TABLE_TOPS. */
  readonly table: number;
  /** Left out when the board in play is untouched, or cleared. */
  readonly progress?: IProgress;
}

/** What is written for a run. */
interface ISavedRun {
  readonly tier: number;
  readonly seed: number;
  readonly board: number;
  readonly results: readonly IResult[];
  readonly table: number;
  /** The board's tiles, to tell if a change to the generator has made this seed a different board. */
  readonly tiles: readonly number[];
  readonly progress?: IProgress;
}

export function packRun({run, table, progress}: ISession): string {
  const {puzzle, board, results} = run;
  const saved: ISavedRun = {tier: puzzle.tier, seed: puzzle.seed, board, results, table, tiles: puzzle.tiles, progress};
  return JSON.stringify(saved);
}

const isIndex = (value: unknown, length: number) => Number.isInteger(value) && Number(value) >= 0 && Number(value) < length;

/** Undefined if there is no run, or it can't be read. */
export function unpackRun(text: string | null): ISession | undefined {
  try {
    const saved = JSON.parse(text ?? 'null') as ISavedRun | null;
    if (!saved || !isIndex(saved.tier, TIERS.length) || !isIndex(saved.board, RUN_BOARDS.length)) { return undefined; }
    if (!Number.isFinite(saved.seed) || !Array.isArray(saved.results)) { return undefined; }
    const {tier, seed, board, results, table, tiles, progress} = saved;
    const run = {board, results, ...makeRunBoard(tier, seed, board)};
    // if the board has changed, it starts again, but the boards already cleared still count
    const same = JSON.stringify(tiles) === JSON.stringify(run.puzzle.tiles);
    return {run, table, progress: same ? progress : undefined};
  } catch { return undefined; }
}

/** Anything missing or odd is replaced by its value in a new profile. */
export function unpackProfile(text: string | null): IProfile {
  const empty = newProfile();
  try {
    const saved = JSON.parse(text ?? 'null') as Partial<IProfile> | null;
    return {
      xp: Number.isFinite(saved?.xp) ? Math.max(0, saved!.xp!) : empty.xp,
      best: empty.best.map((_, tier) => saved?.best?.[tier] ?? null),
    };
  } catch { return empty; }
}

/** The same shape as `empty`, with each count that was saved. Anything missing or odd is 0. */
function counts<Name extends string>(saved: object | null | undefined, empty: Record<Name, number>): Record<Name, number> {
  const names = Object.keys(empty) as Name[];
  return Object.fromEntries(names.map((name) => {
    const value = Number((saved as Partial<Record<Name, unknown>> | null)?.[name]);
    return [name, Number.isFinite(value) ? Math.max(0, value) : 0];
  })) as Record<Name, number>;
}

export function unpackStats(text: string | null): IStats {
  const {fruits, medals, ...rest} = newStats();
  try {
    const saved = JSON.parse(text ?? 'null') as Partial<IStats> | null;
    return {...counts(saved, rest), fruits: counts(saved?.fruits, fruits), medals: counts(saved?.medals, medals)};
  } catch { return newStats(); }
}

export function unpackLearned(text: string | null): readonly Lesson[] {
  try {
    const saved: unknown = JSON.parse(text ?? 'null');
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

// storage fails in some private windows: then the game lasts just this visit
function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, text: string | null): void {
  try {
    if (text === null) { localStorage.removeItem(key); } else { localStorage.setItem(key, text); }
  } catch { /* nothing to be done */ }
}

export const loadProfile = () => unpackProfile(read(PROFILE_KEY));
export const saveProfile = (profile: IProfile) => write(PROFILE_KEY, JSON.stringify(profile));
/** What has already been explained, or skipped. */
export const loadLearned = () => unpackLearned(read(LEARNED_KEY));
export const saveLearned = (learned: readonly Lesson[]) => write(LEARNED_KEY, JSON.stringify(learned));
export const loadStats = () => unpackStats(read(STATS_KEY));
export const saveStats = (stats: IStats) => write(STATS_KEY, JSON.stringify(stats));
export const loadRun = () => unpackRun(read(RUN_KEY));
/** Saves the run in play, or forgets it if there is none. */
export const saveRun = (session: ISession | undefined) => write(RUN_KEY, session ? packRun(session) : null);
/** Whether the developer tools were left open. */
export const loadDevOpen = () => read(DEV_OPEN_KEY) === 'true';
export const saveDevOpen = (open: boolean) => write(DEV_OPEN_KEY, open ? 'true' : null);
