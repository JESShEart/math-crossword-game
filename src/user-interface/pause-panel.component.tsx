import {useRef} from 'react';
import GameButton from './game-button.component';
import './panel.css';
import {useModal} from './useModal';

export default function PausePanel({time, onResume}: {time: string; onResume: () => void}) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose: onResume, quiet: true});
  return (
    <div ref={ref} className='panel-backdrop'>
      <section className='panel' role='dialog' aria-modal aria-label='Paused'>
        <h2>Paused</h2>
        <p>The clock is stopped at {time}, and the board is covered until you're back.</p>
        <GameButton variant='primary' onClick={onResume}>Resume</GameButton>
      </section>
    </div>
  );
}
