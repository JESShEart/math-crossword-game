/** The drawings in the math book, made from the board's own squares, tiles and marks. */
import {CSSProperties, ReactNode} from 'react';
import {Mod} from '../engine/equation';
import {ModMark, Sign} from './board.component';
import {TILE, tileSpot} from './layout';
import StudPicture from './stud-picture.component';

/** A square to fill, with a tile on it. */
export function TileSquare({mod = null, mystery, children}: {mod?: Mod; mystery?: boolean; children: ReactNode}) {
  const {dx, dy, scale} = tileSpot(mod);
  const style = {'--side': TILE * scale, '--scale': scale, left: `${50 + dx * 100}%`, top: `${50 + dy * 100}%`} as CSSProperties;
  return (
    <span className='book-square well'>
      {mod && <ModMark mod={mod}/>}
      <span className='book-tile' style={style}>
        <span className={`tile-face ${mystery ? 'tile-face--mystery' : ''}`}>{children}</span>
      </span>
    </span>
  );
}

/** Splits "3 + [5] = 8" into its numbers and signs. */
const parts = (line: string) => line.split(' ');
/** How a screen reader should read it. */
const spoken = (line: string) => line.replace(/[[\]]/g, '').replace('−', 'minus').replace('×', 'times').replace('÷', 'divided by')
  .replace('(', 'open parenthesis, ').replace(')', ', close parenthesis');

/** A line of the board, such as "3 + [5] = 8" or "20 = (2 + 3) × 4". A number in square brackets is on a tile. */
export function BoardLine({line, down, children}: {line: string; down?: boolean; children?: ReactNode}) {
  return (
    <span className={`book-line ${down ? 'book-line--down' : ''}`} role='img' aria-label={spoken(line)}>
      {parts(line).map((part, k, all) => {
        if (part.startsWith('[')) { return <TileSquare key={k} mystery={part === '[?]'}>{part.slice(1, -1)}</TileSquare>; }
        if (k % 2 === 0) { return <span key={k} className='book-square given'>{part.replace(/[()]/, '')}</span>; }
        // a parenthesis is drawn beside the sign, as on the board
        const paren = all[k + 1].startsWith('(') ? '(' : all[k - 1].endsWith(')') ? ')' : undefined;
        return <span key={k} className='book-square op'><Sign paren={paren}>{part}</Sign></span>;
      })}
      {children}
    </span>
  );
}

/** A column beside the same equation written out, with a finger and a ring moving along both together. */
export function ReadDown({line}: {line: string}) {
  return (
    <div className='book-read'>
      <BoardLine line={line} down>
        <i className='book-ring'/>
        <svg className='book-finger' viewBox='0 0 40 30' aria-hidden>
          <rect x='16' y='5' width='22' height='22' rx='7'/>
          <rect x='2' y='5' width='26' height='8' rx='4'/>
          <path d='M19 18h8M19 22.5h7'/>
        </svg>
      </BoardLine>
      <div>
        <p>reads as</p>
        <span className='book-flat' aria-hidden>
          {parts(line).map((part, k) => <span key={k}>{part}</span>)}
          <i className='book-ring'/>
        </span>
      </div>
    </div>
  );
}

/** One step of working out an equation. `*2 × 3*` marks what is worked out next. */
const Step = ({children}: {children: string}) => (
  <div>{children.split('*').map((part, k) => (k % 2 ? <mark key={k}>{part}</mark> : part))}</div>
);

/**
 * An equation worked out one step to a line. After the first step it forks: the right way goes on
 * down the left, and beside it a wrong one is a dead end. They end in the board's own markers.
 */
export function Steps({steps, wrong}: {steps: readonly string[]; wrong: string}) {
  const [first, ...rest] = steps;
  return (
    <div className='book-steps'>
      <Step>{first}</Step>
      <svg className='book-fork' viewBox='0 0 100 14' preserveAspectRatio='none' aria-hidden>
        <path d='M48 1 25 13'/><path className='book-fork-wrong' d='M52 1 75 13'/>
      </svg>
      <div className='book-ways'>
        <div className='book-right'>
          {rest.map((step) => <Step key={step}>{step}</Step>)}
          <svg className='book-end' viewBox='-12 -12 24 24' role='img' aria-label='Right'><StudPicture look='clean'/></svg>
        </div>
        <div className='book-wrong'>
          <div>
            <svg viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden><path d='M4 37 96 3'/></svg>
            <span>{wrong}</span>
          </div>
          <svg className='book-end' viewBox='-12 -12 24 24' role='img' aria-label='Wrong'><StudPicture look='bad'/></svg>
        </div>
      </div>
    </div>
  );
}

/** 3 rows of 3 dots. */
export function DotSquare() {
  return (
    <svg className='book-shape' viewBox='0 0 60 60' role='img' aria-label='3 rows of 3 dots'>
      {Array.from({length: 9}, (_, k) => <circle key={k} cx={10 + (k % 3) * 20} cy={10 + Math.floor(k / 3) * 20} r='7'/>)}
    </svg>
  );
}

/** A cube, 2 blocks each way. */
export function BlockCube() {
  return (
    <svg className='book-shape' viewBox='0 0 60 60' role='img' aria-label='A cube, 2 blocks each way'>
      <path className='book-cube-top' d='M30 4 54 17 30 30 6 17Z'/>
      <path className='book-cube-left' d='M6 17 30 30V57L6 44Z'/>
      <path className='book-cube-right' d='M54 17 30 30V57L54 44Z'/>
      <path className='book-cube-lines' d='M18 10.5 42 23.5V50.5M42 10.5 18 23.5V50.5M6 30.5 30 43.5 54 30.5'/>
    </svg>
  );
}
