import {memo} from 'react';
import {Mod, MODS, SYMBOLS} from '../engine/equation';
import {Bonuses} from '../engine/bonus';
import {IPuzzle} from '../engine/generator';
import './board.component.css';
import {ILayout} from './layout';
import {bonusTip, STUD_TIP, StudLook} from './studs';
import {tip} from './tooltip';

const OP_CLASS = {'+': 'plus', '-': 'minus', '*': 'times', '/': 'divide', '=': 'equals'};
const MOD_NAME = {sq: 'squared', cube: 'cubed', root: 'square root'};
const MOD_TIP = {
  sq: 'The tile here is squared: 3² = 3 × 3 = 9.',
  cube: 'The tile here is cubed: 2³ = 2 × 2 × 2 = 8.',
  root: 'This takes the square root of the tile here: √49 = 7.',
};

function Printed({value, mod}: {value: number; mod: Mod}) {
  if (mod === 'root') { return <span>√<span className='under-root'>{value}</span></span>; }
  return <span>{value}{mod && <sup>{MODS[mod].text}</sup>}</span>;
}

const STAR = 'M0-11 3-6.2 8.6-6.9 6.9-1.5 10.7 2.6 5.4 4.3 4.6 9.8 0 6.8-4.6 9.8-5.4 4.3'
  + '-10.7 2.6-6.9-1.5-8.6-6.9-3-6.2Z';

/** The marker at the end of a row or column. Its shape changes along with its colour. */
function Stud({look, line}: {look: StudLook; line: 'row' | 'column'}) {
  return (
    <svg viewBox='-12 -12 24 24' role='img' aria-label={STUD_TIP[look](line)} {...tip(STUD_TIP[look](line))}>
      <g key={look} className={`stud-face stud-face--${look}`}>
        {look === 'clean'
          ? <path className='stud-body' d={STAR}/>
          : <circle className='stud-body' r={look === 'open' ? 5 : 9.5}/>}
        {(look === 'clean' || look === 'mended') && <path className='stud-mark' d='M-3.6 .2-1 2.8 3.8-2.6'/>}
        {look === 'bad' && <path className='stud-mark' d='M-4.6-2.2H4.6M-4.6 2.2H4.6M2.6-5.6-2.6 5.6'/>}
      </g>
    </svg>
  );
}

interface IProps {
  readonly puzzle: IPuzzle;
  readonly bonuses: Bonuses;
  readonly layout: ILayout;
  /** One for each of the 8 lines: rows, then columns. */
  readonly looks: readonly StudLook[];
  /** The blank the dragged tile would land on. */
  readonly target?: number;
}

/** The board without its tiles, which are drawn over it. */
function Board({puzzle, bonuses, layout, looks, target}: IProps) {
  const {cell, frame, board} = layout;
  const place = (row: number, column: number) => ({left: frame + column * cell, top: frame + row * cell, width: cell, height: cell});
  const squares = Array.from({length: 49}, (_, k) => {
    const row = Math.floor(k / 7);
    const column = k % 7;
    const [i, j] = [row >> 1, column >> 1];
    const style = place(row, column);
    if (row % 2 && column % 2) { return null; }
    if (row % 2 || column % 2) {
      const line = row % 2 ? 4 + j : i;
      const op = row % 2 ? puzzle.colOps[j][i] : puzzle.rowOps[i][j];
      return (
        <div key={k} className={`square op op--${OP_CLASS[op]} ${looks[line] === 'bad' ? 'op--bad' : ''}`} style={style}>
          {SYMBOLS[op]}
        </div>
      );
    }
    const value = puzzle.givens[i][j];
    const mod = puzzle.mods[i][j];
    if (value !== null) {
      return <div key={k} className='square given' style={style}><Printed value={value} mod={mod}/></div>;
    }
    const blank = puzzle.blanks.findIndex(([a, b]) => a === i && b === j);
    const bonus = bonuses[blank];
    const name = mod ? `, ${MOD_NAME[mod]}` : bonus > 1 ? `, times ${bonus} bonus` : '';
    const about = mod ? tip(MOD_TIP[mod]) : bonus > 1 ? tip(bonusTip(bonus)) : {};
    return (
      <div
        key={k} className={`square well ${bonus > 1 ? `well--x${bonus}` : ''} ${target === blank ? 'well--target' : ''}`}
        style={style} data-blank={blank} role='img' aria-label={`Blank${name}`} {...about}
      >
        {bonus > 1 && <span className='well-bonus'>×{bonus}<small>points</small></span>}
      </div>
    );
  });
  return (
    <div className='board' style={{left: board.x, top: board.y, width: board.width, height: board.height, fontSize: cell * 0.46}}>
      {squares}
      {looks.map((look, line) => {
        const at = 0.5 + (line % 4) * 2;
        const along = frame + at * cell;
        const edge = frame * 1.5 + 7 * cell;
        const size = frame * 0.86;
        const isRow = line < 4;
        return (
          <div
            key={line} className='stud' data-line={line} data-look={look}
            style={{left: (isRow ? edge : along) - size / 2, top: (isRow ? along : edge) - size / 2, width: size, height: size}}
          >
            <Stud look={look} line={isRow ? 'row' : 'column'}/>
          </div>
        );
      })}
    </div>
  );
}

export default memo(Board);
