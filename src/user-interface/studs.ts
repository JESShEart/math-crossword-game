import {LineState} from '../engine/equation';

/** How the marker at the end of a line looks. 'clean': true, and never wrong. 'mended': true, but was wrong once. */
export type StudLook = 'open' | 'clean' | 'mended' | 'bad';

export const STUD_TIP: Record<StudLook, (line: string) => string> = {
  open: (line) => `This ${line} isn't finished yet.`,
  clean: (line) => `This ${line} adds up, first time. It earns the clean bonus.`,
  mended: (line) => `This ${line} adds up. It was wrong at some point, so there's no clean bonus.`,
  bad: (line) => `This ${line} doesn't add up.`,
};

export function studLook(state: LineState, spoiled: boolean): StudLook {
  if (state === 'open') { return 'open'; }
  if (state === 'bad') { return 'bad'; }
  return spoiled ? 'mended' : 'clean';
}

export const bonusTip = (multiplier: number) => (
  `Bonus square: multiplies the points of its row and its column by ${multiplier}. It's lost if either is ever wrong.`
);
