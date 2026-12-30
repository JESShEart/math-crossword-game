import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {IStats} from '../engine/stats';
import BookPage from './book-pages.component';
import {BOOK_CHAPTERS, PAGE_COUNT, PAGES_EACH} from './bookChapters';
import FruitPicture from './fruit-picture.component';
import GameButton from './game-button.component';
import './math-book.component.css';
import {sounds} from './sound';
import {tip} from './tooltip';
import {ignoreHeldEnter, useModal} from './useModal';

/** Wide enough for two pages side by side. math-book.component.css has the same number. */
const WIDE = window.matchMedia('(min-width: 640px)');
const onWideChange = (run: () => void) => {
  WIDE.addEventListener('change', run);
  return () => WIDE.removeEventListener('change', run);
};

/** Where the book was left open, until the game is closed. */
let bookmark = 0;

interface IProps {
  readonly stats: IStats;
  readonly onClose: () => void;
  /** Starts the tutorial. Leave out during a run. */
  readonly onTutorial?: () => void;
}

/** A school math book laid over the table: the rules, and the math behind them. Arrow keys turn its pages. */
export default function MathBook({stats, onClose, onTutorial}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useSyncExternalStore(onWideChange, () => WIDE.matches);
  const [page, setPage] = useState(() => bookmark);
  useModal(ref, {onClose, initialFocus: '.game-button--primary'});
  useEffect(() => { sounds.paper(); }, []);

  const chapter = Math.floor(page / PAGES_EACH);
  const first = wide ? chapter * PAGES_EACH : page;
  const step = wide ? PAGES_EACH : 1;
  const shown = Array.from({length: step}, (_, k) => first + k);
  const turnTo = (next: number) => {
    if (next < 0 || next >= PAGE_COUNT || next === first) { return; }
    sounds.paper();
    bookmark = next;
    setPage(next);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { turnTo(first - step); }
      if (e.key === 'ArrowRight') { turnTo(first + step); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={ref} className='book-backdrop' onKeyDown={ignoreHeldEnter}>
      <section className='book' role='dialog' aria-modal aria-label='Math book'>
        <nav className='book-tabs' aria-label='Chapters'>
          {BOOK_CHAPTERS.map(({name, tab}, k) => (
            // eslint-disable-next-line no-restricted-syntax -- one-off: a paper tab on the book's edge, not a block on the table
            <button
              key={name} type='button' className='book-tab' aria-label={name} aria-current={k === chapter ? 'page' : undefined}
              {...tip(name)} onClick={() => turnTo(k * PAGES_EACH)}
            >
              {tab ?? <svg viewBox='0 0 100 100' aria-hidden><FruitPicture fruit='cherries'/></svg>}
            </button>
          ))}
        </nav>
        <div className='book-pages'>
          {shown.map((k) => (
            <article key={k} className='book-page'>
              <h2>{BOOK_CHAPTERS[chapter].name}</h2>
              <BookPage page={k} stats={stats} onTutorial={onTutorial}/>
              <footer>{k + 1}</footer>
            </article>
          ))}
        </div>
        <div className='book-buttons'>
          <GameButton variant='icon' aria-label='Previous page' disabled={first === 0} onClick={() => turnTo(first - step)}>
            <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3' strokeLinecap='round'><path d='m15 5-7 7 7 7'/></svg>
          </GameButton>
          <GameButton variant='primary' onClick={onClose}>Close</GameButton>
          <GameButton variant='icon' aria-label='Next page' disabled={first + step >= PAGE_COUNT} onClick={() => turnTo(first + step)}>
            <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3' strokeLinecap='round'><path d='m9 5 7 7-7 7'/></svg>
          </GameButton>
        </div>
      </section>
    </div>
  );
}
