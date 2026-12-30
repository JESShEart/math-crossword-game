import {memo, ReactNode} from 'react';
import {Mod, MODS, SYMBOLS} from '../engine/equation';
import {Fruits} from '../engine/fruit';
import {IPuzzle} from '../engine/generator';
import './board.component.css';
import {ILayout, squareCentre, TILE, tileSpot} from './layout';
import {FRUIT_NAME, fruitWorth} from './fruit';
import StudPicture from './stud-picture.component';
import {STUD_TIP, StudLook} from './studs';
import {tip} from './tooltip';

const MOD_NAME = {sq: 'squared', cube: 'cubed', root: 'square root'};

/** Half the width of one printed digit, in hundredths of a square. */
const HALF_DIGIT = 14;

/** A given number. With a power or root it is drawn as one picture, so the √ always joins the bar over its number. */
function Printed({value, mod}: {value: number; mod: Mod}) {
  if (!mod) { return <span>{value}</span>; }
  const root = mod === 'root';
  // moved over, so the number and its mark are centred together
  const x = root ? 60 : 38;
  const half = String(value).length * HALF_DIGIT;
  const bar = x - half - 4;
  return (
    <svg className='printed' viewBox='0 0 100 100' role='img' aria-label={root ? `√${value}` : `${value}${MODS[mod].text}`}>
      <text x={x} y={root ? 72 : 69}>{value}</text>
      {root
        ? <path d={`M${bar - 19} 58 ${bar - 13} 54 ${bar - 7} 80 ${bar} 25H${x + half + 3}`}/>
        : <text className='printed-power' x={x + half + 12} y='42'>{mod === 'sq' ? 2 : 3}</text>}
    </svg>
  );
}

/** The √ or the small ² beside the tile. Drawn in the square, so it reads as √49 or 7² once a tile is there. */
export function ModMark({mod}: {mod: NonNullable<Mod>}) {
  return (
    <svg className='mod-mark' viewBox='0 0 100 100'>
      {mod === 'root'
        ? <path d='M3 62 10 57 17 90 23 15H96'/>
        : <text x='86' y='37' textAnchor='middle'>{mod === 'sq' ? 2 : 3}</text>}
    </svg>
  );
}

/**
 * A sign, with the parenthesis beside it if there is one. It goes in the sign's square because no
 * column uses that one, and parentheses are only for the row.
 */
export function Sign({paren, children}: {paren?: '(' | ')'; children: ReactNode}) {
  if (!paren) { return children; }
  const isOpen = paren === '(';
  return (
    <>
      <span className={isOpen ? 'sign--left' : 'sign--right'}>{children}</span>
      <span className={`paren ${isOpen ? 'paren--open' : 'paren--close'}`}>{paren}</span>
    </>
  );
}

/** The marker at the end of a row or column. */
function Stud({look, line}: {look: StudLook; line: 'row' | 'column'}) {
  return (
    <svg
      viewBox='-12 -12 24 24'
      role='img'
      aria-label={`This ${line}: ${STUD_TIP[look]}`}
      {...tip(STUD_TIP[look])}
    >
      <StudPicture key={look} look={look}/>
    </svg>
  );
}

interface IProps {
  readonly puzzle: IPuzzle;
  /** The fruits still to be won. */
  readonly fruits: Fruits;
  readonly layout: ILayout;
  /** One for each of the 8 lines: rows, then columns. */
  readonly looks: readonly StudLook[];
  /** The blanks a tile could go on, while one is being dragged. */
  readonly open?: readonly number[];
  /** The blank the dragged tile would land on. */
  readonly target?: number;
}

/** The board without its tiles, which are drawn over it. */
function Board({puzzle, fruits, layout, looks, open, target}: IProps) {
  const {cell, frame, board} = layout;
  const place = (row: number, column: number) => {
    const {x, y} = squareCentre(layout, row, column);
    return {left: x - board.x - cell / 2, top: y - board.y - cell / 2, width: cell, height: cell};
  };
  const squares = Array.from({length: 49}, (_, k) => {
    const row = Math.floor(k / 7);
    const column = k % 7;
    const [i, j] = [row >> 1, column >> 1];
    const style = place(row, column);
    if (row % 2 && column % 2) { return <div key={k} className='square unused' style={style}/>; }
    if (row % 2 || column % 2) {
      const line = row % 2 ? 4 + j : i;
      const op = row % 2 ? puzzle.colOps[j][i] : puzzle.rowOps[i][j];
      const hasParens = !(row % 2) && puzzle.parens.includes(i);
      const paren = !hasParens || j === 1 ? undefined : j === 0 ? '(' : ')';
      return (
        <div key={k} className={`square op ${looks[line] === 'bad' ? 'op--bad' : ''}`} style={style}>
          <Sign paren={paren}>{SYMBOLS[op]}</Sign>
        </div>
      );
    }
    const value = puzzle.givens[i][j];
    const mod = puzzle.mods[i][j];
    if (value !== null) {
      return <div key={k} className='square given' style={style}><Printed value={value} mod={mod}/></div>;
    }
    const blank = puzzle.blanks.findIndex(([a, b]) => a === i && b === j);
    const fruit = fruits[blank];
    const name = `Blank${mod ? `, ${MOD_NAME[mod]}` : ''}${fruit ? `, ${FRUIT_NAME[fruit].toLowerCase()} ${fruitWorth(fruit)}` : ''}`;
    const spot = tileSpot(mod);
    const side = cell * TILE * spot.scale;
    return (
      <div
        key={k}
        className={`square well ${
          open?.includes(blank) ? 'well--open' : ''} ${target === blank ? 'well--target' : ''}`}
        style={style} role='img' aria-label={name} {...(fruit ? tip(fruitWorth(fruit)) : {})}
      >
        {mod && <ModMark mod={mod}/>}
        <div
          className='well-slot' data-blank={blank}
          style={{left: `${50 + spot.dx * 100}%`, top: `${50 + spot.dy * 100}%`, width: side, height: side}}
        />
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
