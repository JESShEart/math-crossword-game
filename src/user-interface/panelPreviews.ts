/** The panels the developer tools can show with made-up scores. */
export interface IPreview {
  readonly name: string;
  /** How many of each board's 8 equations were clean, first board to last. */
  readonly clean: readonly number[];
  readonly newBest?: boolean;
}

/** Scorecards for the last board listed. */
export const SCORE_PREVIEWS: readonly IPreview[] = [
  {name: 'Messy', clean: [8, 5]},
  {name: 'Clean', clean: [8, 8, 8]},
  {name: 'Last board', clean: [8, 8, 8, 8, 8]},
];
export const RUN_PREVIEWS: readonly IPreview[] = [
  {name: 'Gold, new best', clean: [8, 8, 8, 8, 8], newBest: true},
  {name: 'Silver, new best', clean: [8, 6, 8, 7, 8], newBest: true},
  {name: 'Silver', clean: [8, 6, 8, 7, 8]},
  {name: 'Bronze', clean: [6, 5, 8, 4, 5]},
  {name: 'Stopped early', clean: [8, 6]},
];
