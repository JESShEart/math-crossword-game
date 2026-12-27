import {LineState} from '../engine/equation';

/**
 * How the marker at the end of a line looks. 'open' and 'clean' have never been wrong; 'cracked' and
 * 'mended' are the same two states for a line that was wrong once.
 */
export type StudLook = 'open' | 'cracked' | 'clean' | 'mended' | 'bad';

export const STUD_TIP: Record<StudLook, (line: string) => string> = {
  open: (line) => `This ${line} isn't finished yet. Swap tiles freely: it only loses the clean bonus if you fill it and it's wrong.`,
  cracked: (line) => `This ${line} isn't finished yet. It was wrong at some point, so there's no clean bonus.`,
  clean: (line) => `This ${line} is correct and was never wrong, so it earns the clean bonus.`,
  mended: (line) => `This ${line} is correct now. It was wrong at some point, so there's no clean bonus.`,
  bad: (line) => `This ${line} is wrong: the math doesn't work out.`,
};

export function studLook(state: LineState, spoiled: boolean): StudLook {
  if (state === 'open') { return spoiled ? 'cracked' : 'open'; }
  if (state === 'bad') { return 'bad'; }
  return spoiled ? 'mended' : 'clean';
}

export const bonusTip = (multiplier: number) => (
  `Bonus square: multiplies the points of its row and its column by ${multiplier}. It's lost if either is ever wrong.`
);
