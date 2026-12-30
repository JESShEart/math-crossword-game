import {ReactNode, useEffect, useRef} from 'react';
import {ILessonCard} from '../engine/tutorial';
import FruitPicture from './fruit-picture.component';
import GameButton from './game-button.component';
import './lesson.component.css';
import {sounds} from './sound';
import StudPicture from './stud-picture.component';
import {ignoreHeldEnter, useModal} from './useModal';

interface IProps {
  readonly title: string;
  /** What to look for on the board, beside the sum or alone. Decoration only: the text has to say it all. */
  readonly picture?: ILessonCard['picture'];
  /** A sum, on a line of its own. */
  readonly math?: string;
  /** What the button says. */
  readonly button?: string;
  readonly children: ReactNode;
  readonly onClose: () => void;
}

/**
 * A step of the tutorial, or its last page, in the middle of the screen until it's read. A step then becomes the
 * note at the bottom, so it's on the same yellow paper rather than a clipboard.
 */
export default function LessonCard({title, picture, math, button = 'Got it', onClose, children}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose});
  useEffect(() => { sounds.paper(); }, []);
  return (
    <div ref={ref} className='lesson-backdrop' onKeyDown={ignoreHeldEnter}>
      <section className='lesson-card' role='dialog' aria-modal aria-label={title}>
        <h2>{title}</h2>
        {(picture || math) && (
          <p className='lesson-math'>
            {picture === 'orange' && <svg viewBox='0 0 100 100' aria-hidden><FruitPicture fruit={picture}/></svg>}
            {(picture === 'clean' || picture === 'bad') && <svg viewBox='-12 -12 24 24' aria-hidden><StudPicture look={picture}/></svg>}
            {math}
          </p>
        )}
        {children}
        <GameButton variant='primary' onClick={onClose}>{button}</GameButton>
      </section>
    </div>
  );
}
