import {ReactNode, useEffect, useRef} from 'react';
import {ILessonCard} from '../engine/tutorial';
import GameButton from './game-button.component';
import './lesson.component.css';
import {sounds} from './sound';
import StickerPicture from './sticker-picture.component';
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
  /** Adds a button to try again, as the main one. The other, and Escape, then keep going. */
  readonly onRetry?: () => void;
}

/**
 * A step of the tutorial, or its last page, in the middle of the screen until it's read. A step then becomes the
 * note at the bottom, so it's on the same yellow paper rather than a clipboard.
 */
export default function LessonCard({title, picture, math, button = 'Got it', onClose, onRetry, children}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose, initialFocus: '.game-button--primary'});
  useEffect(() => { sounds.paper(); }, []);
  return (
    <div ref={ref} className='lesson-backdrop' onKeyDown={ignoreHeldEnter}>
      <section className='lesson-card' role='dialog' aria-modal aria-label={title}>
        <h2>{title}</h2>
        {(picture || math) && (
          <p className='lesson-math'>
            {picture === 'squashed'
              ? <svg className='lesson-squashed' viewBox='0 0 100 100' aria-hidden><StickerPicture fruit='orange' lost/></svg>
              : picture && <svg viewBox='-12 -12 24 24' aria-hidden><StudPicture look={picture}/></svg>}
            {math}
          </p>
        )}
        {children}
        <div className='lesson-buttons'>
          {onRetry && <GameButton variant='plain' onClick={onClose}>Keep going</GameButton>}
          <GameButton variant='primary' onClick={onRetry ?? onClose}>{onRetry ? 'Try again' : button}</GameButton>
        </div>
      </section>
    </div>
  );
}
