import {CSSProperties, useEffect, useRef, useState} from 'react';
import {VERSION} from '../build';
import {Fruit} from '../engine/tuning';
import {GAME_NAME} from '../name';
import AboutPanel from './about-panel.component';
import FruitPicture from './fruit-picture.component';
import GameButton from './game-button.component';
import './title-screen.component.css';

/**
 * The name as a crossword: CROSS and MY across, and MATH down from the M they share. A dot is a
 * black square, a * is a blank to fill, and signs are printed as they are in play. If GAME_NAME
 * changes, so must this.
 */
const ROWS = ['CR+SS', '..MY.', '×.A.−', '*.T..', '=.H..'];
const SIGNS = '×−=';

/**
 * Loose tiles lying around the board: what each says, its place in % of the board, and its lean in
 * degrees. Tiles are only ever numbers.
 */
const LOOSE = [{text: '7', x: 31, y: 85, lean: -14}, {text: '12', x: 85, y: 69, lean: 11}, {text: '3', x: 68, y: 88, lean: -8}];

/** Fruit stickers: the cherries in the blank, as in play, and a slice stuck over the frame. Sizes are in squares. */
const STICKERS: readonly {fruit: Fruit; x: number; y: number; size: number; lean: number}[] = [
  {fruit: 'cherries', x: 13.8, y: 68.1, size: 0.74, lean: 0}, {fruit: 'watermelon', x: 94, y: 93, size: 1.15, lean: 16},
];

/** What is printed on one square. */
function Square({mark}: {mark: string}) {
  if (mark === '.') { return <span className='title-square title-square--unused' aria-hidden/>; }
  if (mark === '*') { return <span className='title-square title-square--blank' aria-hidden><i/></span>; }
  if (SIGNS.includes(mark)) { return <span className='title-square title-square--sign' aria-hidden><i>{mark}</i></span>; }
  return (
    <span className='title-square' aria-hidden>
      {mark === '+' ? <svg viewBox='0 0 100 100'><circle cx='50' cy='50' r='43'/><path d='M50 27V73M27 50H73'/></svg> : <b>{mark}</b>}
    </span>
  );
}

/** The first screen. */
export default function TitleScreen({onPlay}: {onPlay: () => void}) {
  const [about, setAbout] = useState(false);
  const playRef = useRef<HTMLButtonElement>(null);
  // so Enter plays. The ring stays off until the keyboard is used, as with all focus the game moves itself
  useEffect(() => { playRef.current?.focus({focusVisible: false}); }, []);
  return (
    <main className='title-screen'>
      <div className='title-table'>
        <h1 className='title-board' aria-label={GAME_NAME}>
          {ROWS.flatMap((row, i) => [...row].map((mark, j) => <Square key={`${i} ${j}`} mark={mark}/>))}
          {LOOSE.map(({text, x, y, lean}, k) => (
            <span
              key={text} className='title-tile' aria-hidden
              style={{left: `${x}%`, top: `${y}%`, '--lean': `${lean}deg`, '--turn': k} as CSSProperties}
            >
              <span className='tile-face'>{text}</span>
            </span>
          ))}
          {STICKERS.map(({fruit, x, y, size, lean}, k) => (
            <svg
              key={fruit} className='title-sticker' viewBox='0 0 100 100' aria-hidden
              style={{
                left: `${x}%`, top: `${y}%`, width: `${size}em`, height: `${size}em`, '--lean': `${lean}deg`, '--turn': k,
              } as CSSProperties}
            >
              <FruitPicture fruit={fruit}/>
            </svg>
          ))}
        </h1>
        <GameButton ref={playRef} variant='primary' size='large' onClick={onPlay}>Play</GameButton>
      </div>
      <GameButton variant='plain' size='small' className='title-about' onClick={() => setAbout(true)}>About · v{VERSION}</GameButton>
      {about && <AboutPanel onClose={() => setAbout(false)}/>}
    </main>
  );
}
