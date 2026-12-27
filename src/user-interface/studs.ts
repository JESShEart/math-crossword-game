import {LineState} from '../engine/equation';

/**
 * How the marker at the end of a line looks. 'open' and 'clean' have never been wrong; 'cracked' and
 * 'mended' are the same two states for a line that was wrong once.
 */
export type StudLook = 'open' | 'cracked' | 'clean' | 'mended' | 'bad';

/** What the marker's tooltip says about the math. An unfinished line has nothing to say yet. */
export const STUD_MATH: Record<StudLook, string | undefined> = {
  open: undefined,
  cracked: undefined,
  clean: 'The math works out!',
  mended: 'The math works out!',
  bad: "The math doesn't work out!",
};

/** Whether the line has never been wrong. The tooltip says "Clean", crossed out if it has. */
export function isClean(look: StudLook): boolean {
  return look === 'open' || look === 'clean';
}

/** The same in words, for screen readers, which don't read out crossing out. */
export function studLabel(look: StudLook, line: string): string {
  const math = STUD_MATH[look] ?? 'Not finished.';
  return `This ${line}: ${math} ${isClean(look) ? 'Clean.' : 'Not clean.'}`;
}

export function studLook(state: LineState, spoiled: boolean): StudLook {
  if (state === 'open') { return spoiled ? 'cracked' : 'open'; }
  if (state === 'bad') { return 'bad'; }
  return spoiled ? 'mended' : 'clean';
}
