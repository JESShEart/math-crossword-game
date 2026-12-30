/**
 * One line of the board: four numbers and three signs, one of them "=", such as 8 = 9 + 4 − 5.
 * × and ÷ come before + and −.
 *
 * Ported from Nick Hart's Math Crossword (https://github.com/nickhart31/Hart-Math-Tools).
 */
export type Op = '+' | '-' | '*' | '/' | '=';
/** A small mark on a square that changes the number in it: ², ³ or √. */
export type Mod = 'sq' | 'cube' | 'root' | null;

export const MODS = {
  sq: {text: '²', apply: (v: number) => v * v},
  cube: {text: '³', apply: (v: number) => v * v * v},
  root: {text: '√', apply: (v: number) => Math.sqrt(v)},
};

export const SYMBOLS: Record<Op, string> = {'+': '+', '-': '−', '*': '×', '/': '÷', '=': '='};

/** What a tile counts as on a square with this mark. */
export const applyMod = (mod: Mod, v: number): number => (mod ? MODS[mod].apply(v) : v);

/** 'open': some number is missing. 'ok': true. 'bad': full, and not true. */
export type LineState = 'open' | 'ok' | 'bad';

/** A number as [top, bottom], so nothing is lost to rounding. */
type Fraction = readonly [number, number];

/** What one side of a line comes to, exactly as plain math gives it. */
function evalSide(nums: readonly Fraction[], ops: readonly Op[]): Fraction {
  let sumTop = 0;
  let sumBottom = 1;
  let sign = 1;
  let i = 0;
  for (;;) {
    let [top, bottom] = nums[i];
    let j = i;
    while (j < ops.length && (ops[j] === '*' || ops[j] === '/')) {
      const [nextTop, nextBottom] = nums[j + 1];
      top *= ops[j] === '*' ? nextTop : nextBottom;
      bottom *= ops[j] === '*' ? nextBottom : nextTop;
      j++;
    }
    sumTop = sumTop * bottom + sign * top * sumBottom;
    sumBottom *= bottom;
    if (j === ops.length) { return [sumTop, sumBottom]; }
    sign = ops[j] === '+' ? 1 : -1;
    i = j + 1;
  }
}

/**
 * Judges a line as plain math. Steps below 0 and fractions on the way are fine, since a player
 * could find such an answer and it would be right. With `parens`, the middle two numbers are in
 * parentheses, as in 20 = (2 + 3) × 4.
 */
export function checkLine(nums: readonly (number | null)[], ops: readonly Op[], parens = false): LineState {
  if (nums.some((n) => n === null)) { return 'open'; }
  let full = (nums as readonly number[]).map((n): Fraction => [n, 1]);
  let signs = ops;
  if (parens) {
    // work out what's inside first, which leaves a line of three numbers
    full = [full[0], evalSide([full[1], full[2]], [ops[1]]), full[3]];
    signs = [ops[0], ops[2]];
  }
  const e = signs.indexOf('=');
  const [leftTop, leftBottom] = evalSide(full.slice(0, e + 1), signs.slice(0, e));
  const [rightTop, rightBottom] = evalSide(full.slice(e + 1), signs.slice(e + 1));
  // dividing by 0, as in 8 ÷ (3 − 3)
  if (leftBottom === 0 || rightBottom === 0) { return 'bad'; }
  const a = leftTop * rightBottom;
  const b = rightTop * leftBottom;
  // the square root of a number that isn't a square isn't whole, so compare with a little room
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)) ? 'ok' : 'bad';
}
