import {useEffect, useRef} from 'react';
import GameButton from './game-button.component';
import './lesson.component.css';
import {sounds} from './sound';
import {ignoreHeldEnter, useModal} from './useModal';

interface IProps {
  readonly title: string;
  readonly text: string;
  readonly onClose: () => void;
}

/**
 * A step of the tutorial, in the middle of the screen until it's read. Then it becomes the note at the bottom,
 * so it's on the same yellow paper rather than a clipboard.
 */
export default function LessonCard({title, text, onClose}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose});
  useEffect(() => { sounds.paper(); }, []);
  return (
    <div ref={ref} className='lesson-backdrop' onKeyDown={ignoreHeldEnter}>
      <section className='lesson-card' role='dialog' aria-modal aria-label={title}>
        <h2>{title}</h2>
        <p>{text}</p>
        <GameButton variant='primary' onClick={onClose}>Got it</GameButton>
      </section>
    </div>
  );
}
