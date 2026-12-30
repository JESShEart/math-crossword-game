/** The panels that teach: the offer of the tutorial, its last page, and what is new on a board. Each is shown once. */
import {ReactNode} from 'react';
import {RUN_BOARDS} from '../engine/tuning';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';
import LessonCard from './lesson-card.component';
import './lesson.component.css';

const Tile = ({children}: {children: ReactNode}) => <div className='tile-face'>{children}</div>;

/** Asks a new player whether they want the tutorial. Escape goes back to the title. */
export function FirstTimePanel({onShow, onSkip, onClose}: {onShow: () => void; onSkip: () => void; onClose: () => void}) {
  return (
    <Clipboard
      title='First time here?' label='First time here?' onClose={onClose}
      picture={<div className='lesson-sum'><Tile>2</Tile>+<Tile>3</Tile>=<Tile>5</Tile></div>}
      buttons={
        <>
          <GameButton variant='plain' onClick={onSkip}>Skip</GameButton>
          <GameButton variant='primary' onClick={onShow}>Show me how</GameButton>
        </>
      }
    >
      <p>Learn to play on a small practice board. It takes about a minute.</p>
    </Clipboard>
  );
}

/** The tutorial's last page. A new player goes on to their first run. */
export function TutorialDonePanel({isFirst, onClose}: {isFirst: boolean; onClose: () => void}) {
  return (
    <LessonCard title='You&apos;ve got it!' button={isFirst ? 'Start playing' : 'Done'} onClose={onClose}>
      <p>A run is up to {RUN_BOARDS.length} boards, each worth more than the last. Stop after any of them.</p>
      <p>Stuck? A hint places a tile for you, but adds time to the clock.</p>
    </LessonCard>
  );
}

/** Something on this board the player hasn't met before. */
export type News = 'powers' | 'parens' | 'mystery';

const NEWS: Record<News, {title: string; picture: ReactNode; text: ReactNode}> = {
  powers: {
    title: 'Powers and roots',
    picture: <div className='lesson-sum'><Tile>3</Tile><sup>2</sup>= 9</div>,
    text: (
      <>
        <p>Some squares have a power or a root. It works on whatever tile you put there.</p>
        <p>3² = 3 × 3 = 9<br/>2³ = 2 × 2 × 2 = 8<br/>√9 = 3, since 3 × 3 = 9</p>
        <p>It&apos;s in the math book if you forget.</p>
      </>
    ),
  },
  parens: {
    title: 'Parentheses',
    picture: <div className='lesson-sum'>(<Tile>2</Tile>+<Tile>3</Tile>)<span>× 4</span></div>,
    text: (
      <>
        <p>Work out what&apos;s inside the parentheses first.</p>
        <p>(2 + 3) × 4 = 5 × 4 = 20</p>
        <p>They&apos;re only for the row. Going down a column, pay them no attention.</p>
      </>
    ),
  },
  mystery: {
    title: 'The mystery tile',
    picture: <div className='tile-face tile-face--mystery'>?</div>,
    text: (
      <>
        <p>Once the other numbers in its row or column are in, it turns into the one that&apos;s missing.</p>
        <p>One number has to suit both its row and its column.</p>
      </>
    ),
  },
};

export function NewsPanel({news, onClose}: {news: News; onClose: () => void}) {
  const {title, picture, text} = NEWS[news];
  return (
    <Clipboard
      title={title} label={title} onClose={onClose} picture={picture}
      buttons={<GameButton variant='primary' onClick={onClose}>Got it</GameButton>}
    >
      {text}
    </Clipboard>
  );
}
