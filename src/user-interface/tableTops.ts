/**
 * What the board can sit on. All pale and muted, so the board, buttons and clock stand out on every
 * one. The patterns themselves are in table-top.component.css.
 */
export interface ITableTop {
  readonly name: string;
  readonly kind: 'checks' | 'plaid' | 'gingham' | 'stripes' | 'dots' | 'fruit' | 'graph' | 'planks' | 'linen' | 'paper';
  readonly color: string;
  /** The color of its pattern. */
  readonly mark?: string;
  /** The thin lines of a plaid. */
  readonly line?: string;
}

export const TABLE_TOPS: readonly ITableTop[] = [
  {name: 'picnic checks', kind: 'checks', color: '#fdfaf6', mark: 'rgb(176 58 50 / 0.24)'},
  {name: 'butter checks', kind: 'checks', color: '#fdfcf8', mark: 'rgb(200 156 52 / 0.14)'},
  {name: 'blue plaid', kind: 'plaid', color: '#fbfaf6', mark: 'rgb(74 124 150 / 0.15)', line: 'rgb(176 58 50 / 0.2)'},
  {name: 'rose plaid', kind: 'plaid', color: '#fdfaf8', mark: 'rgb(178 92 96 / 0.13)', line: 'rgb(70 110 90 / 0.24)'},
  {name: 'sage gingham', kind: 'gingham', color: '#fcfdfa', mark: 'rgb(92 130 80 / 0.15)'},
  {name: 'tea towel', kind: 'stripes', color: '#f7f6f1', mark: 'rgb(62 98 150 / 0.32)'},
  {name: 'polka dots', kind: 'dots', color: '#d3e2e7', mark: 'rgb(255 255 255 / 0.85)'},
  {name: 'fruit print', kind: 'fruit', color: '#fdfbf5'},
  {name: 'graph paper', kind: 'graph', color: '#fbfdfd', mark: 'rgb(70 130 165 / 0.2)'},
  {name: 'white planks', kind: 'planks', color: '#e9e6df', mark: 'rgb(70 60 50 / 0.3)'},
  {name: 'mist linen', kind: 'linen', color: '#d9e3e4'},
  {name: 'lavender linen', kind: 'linen', color: '#e1dfe9'},
  {name: 'white paper', kind: 'paper', color: '#fbfaf7'},
  {name: 'sky paper', kind: 'paper', color: '#e4eef4'},
];

/** How many boards go by before a table top may come back: more than a run has. */
const REST = 6;
const recent: number[] = [];

/** The index of a random table top, and not one used lately. */
export function nextTableTop(current?: number): number {
  if (current !== undefined) { recent.push(current); }
  recent.splice(0, recent.length - REST);
  const others = TABLE_TOPS.map((_, k) => k).filter((k) => !recent.includes(k));
  return others[Math.floor(Math.random() * others.length)];
}
