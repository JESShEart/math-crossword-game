import {useEffect, useRef, useState} from 'react';
import {IScore} from '../engine/game';
import {clockText} from './clock';
import GameButton from './game-button.component';
import {reducedMotion} from './motion';
import './panel.css';
import './score-panel.component.css';
import {sounds} from './sound';
import {useModal} from './useModal';

const FIRST_MS = 350;
/** From one line starting to the next. */
const LINE_MS = 650;
/** How long a line counts up for. */
const COUNT_MS = 450;

interface IProps {
  readonly score: IScore;
  /** The final time, hints included. */
  readonly seconds: number;
  /** How much of that time came from hints. */
  readonly penalty: number;
  readonly onNewBoard: () => void;
}

/** Adds up the score one line at a time. A press anywhere on the panel skips to the end. */
export default function ScorePanel({score, seconds, penalty, onNewBoard}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {quiet: true});
  const lines = [
    {name: '8 equations', points: score.equations},
    {name: `${score.cleanCount} solved clean`, points: score.clean},
    {name: 'Bonus squares', points: score.bonus},
    {name: `Time ${clockText(seconds)}${penalty > 0 ? ` (hints +${clockText(penalty)})` : ''}`, points: score.time},
  ];
  const count = lines.length;
  const end = FIRST_MS + count * LINE_MS;
  const [now, setNow] = useState(() => (reducedMotion() ? end : 0));
  const [skipped, setSkipped] = useState(false);
  const at = skipped ? end : now;

  useEffect(() => {
    if (skipped || reducedMotion()) {
      sounds.total();
      return undefined;
    }
    const start = performance.now();
    let started = 0;
    let frame = requestAnimationFrame(function tick(time) {
      const passed = Math.max(0, time - start);
      if (started < count && passed >= FIRST_MS + started * LINE_MS) { sounds.tally(started++); }
      setNow(Math.min(passed, end));
      if (passed < end) { frame = requestAnimationFrame(tick); } else { sounds.total(); }
    });
    return () => cancelAnimationFrame(frame);
  }, [skipped, count, end]);

  const shown = lines.map(({points}, k) => {
    const t = Math.min(1, Math.max(0, (at - FIRST_MS - k * LINE_MS) / COUNT_MS));
    return Math.round(points * t);
  });
  const done = at >= end;

  return (
    <div ref={ref} className='panel-backdrop'>
      <section
        className='panel' role='dialog' aria-modal aria-label='Board solved'
        onPointerDown={() => { if (!done) { setSkipped(true); } }}
      >
        <h2>It all adds up!</h2>
        <dl className='score-lines'>
          {lines.map(({name}, k) => (
            <div key={name} className={at >= FIRST_MS + k * LINE_MS ? 'score-line score-line--in' : 'score-line'}>
              <dt>{name}</dt><dd>{shown[k]}</dd>
            </div>
          ))}
          <div className='score-total' data-done={done}>
            <dt>Total</dt><dd>{shown.reduce((a, b) => a + b, 0)}</dd>
          </div>
        </dl>
        <GameButton variant='primary' onClick={onNewBoard}>New board</GameButton>
      </section>
    </div>
  );
}
