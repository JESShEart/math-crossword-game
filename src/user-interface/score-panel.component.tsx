import {ReactNode, useEffect, useState} from 'react';
import {IScore} from '../engine/game';
import {boardPoints, isLastBoard} from '../engine/run';
import {POINTS, RUN_BOARDS} from '../engine/tuning';
import Clipboard from './clipboard.component';
import {clockText} from './clock';
import GameButton from './game-button.component';
import {reducedMotion} from './motion';
import {pointsText} from './points';
import './score-panel.component.css';
import {sounds} from './sound';
import Stamp from './stamp.component';

const FIRST_MS = 350;
/** From one line starting to the next. */
const LINE_MS = 650;
/** How long a line counts up for. */
const COUNT_MS = 450;

interface ILine {
  readonly name: ReactNode;
  readonly points: number;
  /** The most it could have been. Shown only when some of it was missed. */
  readonly most?: number;
}

interface IProps {
  readonly score: IScore;
  /** Which board of the run it was, counting from 0. */
  readonly board: number;
  /** The points from the run's earlier boards. */
  readonly earlier: number;
  /** The final time, hints included. */
  readonly seconds: number;
  /** How much of that time came from hints. */
  readonly penalty: number;
  /** Whether it has been counted up before, so it shows the final score at once. */
  readonly counted: boolean;
  readonly onNext: () => void;
  /** Ends the run here. */
  readonly onFinish: () => void;
}

/** Adds up the score one line at a time. A press anywhere on the panel skips to the end. */
export default function ScorePanel({score, board, earlier, seconds, penalty, counted, onNext, onFinish}: IProps) {
  const {multiplier} = RUN_BOARDS[board];
  const last = isLastBoard(board);
  const next = last ? undefined : RUN_BOARDS[board + 1];
  const equationCount = score.equations / POINTS.equation;
  const lines: ILine[] = [
    {name: <>{equationCount} equations <small>{POINTS.equation} each</small></>, points: score.equations},
    {
      name: <>{score.cleanCount} of {equationCount} clean <small>{POINTS.clean} each</small></>,
      points: score.clean, most: equationCount * POINTS.clean,
    },
    {
      name: (
        <>
          Bonus{' '}
          {score.bonusSquares.map(({multiplier: times, kept}, k) => (
            <span key={k} className='score-bonus' data-kept={kept} role='img' aria-label={`times ${times}, ${kept ? 'kept' : 'lost'}`}>
              ×{times}
            </span>
          ))}
        </>
      ),
      points: score.bonus, most: score.bonusSquares.reduce((sum, {points}) => sum + points, 0),
    },
    {name: `Time ${clockText(seconds)}${penalty > 0 ? ` (hints +${clockText(penalty)})` : ''}`, points: score.time},
    ...(multiplier > 1 ? [{name: `Board ${board + 1}, ×${multiplier}`, points: boardPoints(score, board) - score.total}] : []),
  ];
  const count = lines.length;
  const end = FIRST_MS + count * LINE_MS;
  const [now, setNow] = useState(() => (reducedMotion() ? end : 0));
  const [skipped, setSkipped] = useState(counted);
  const at = skipped ? end : now;

  useEffect(() => {
    if (skipped || reducedMotion()) {
      if (!counted) { sounds.total(); }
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
  }, [skipped, counted, count, end]);

  const shown = lines.map(({points}, k) => {
    const t = Math.min(1, Math.max(0, (at - FIRST_MS - k * LINE_MS) / COUNT_MS));
    return Math.round(points * t);
  });
  const done = at >= end;

  return (
    <Clipboard
      title='It all adds up!' label='Board solved' onPointerDown={() => { if (!done) { setSkipped(true); } }}
      buttons={last ? <GameButton variant='primary' onClick={onFinish}>See your run</GameButton> : (
        <>
          <GameButton variant='plain' onClick={onFinish}>Finish</GameButton>
          <GameButton variant='primary' onClick={onNext}>Next board</GameButton>
        </>
      )}
    >
      <div className='score-card'>
        <dl className='score-lines'>
          {lines.map(({name, points, most = points}, k) => (
            <div key={k} className={at >= FIRST_MS + k * LINE_MS ? 'score-line score-line--in' : 'score-line'}>
              <dt>{name}</dt><dd>{pointsText(shown[k])}{most > points && <small> of {pointsText(most)}</small>}</dd>
            </div>
          ))}
          <div className='score-total' data-done={done}>
            <dt>Total</dt><dd>{pointsText(shown.reduce((a, b) => a + b, 0))}</dd>
          </div>
        </dl>
        {done && score.cleanCount === 8 && <Stamp className='score-stamp'>CLEAN!</Stamp>}
      </div>
      {next && (
        <p className='score-next'>
          {/* held back until the total is in, so it doesn't give it away */}
          {board > 0 && (
            <span className='score-so-far' data-done={done}>
              Run so far: <b>{pointsText(earlier + boardPoints(score, board))}</b>
            </span>
          )}
          Board {board + 2}: <b>×{next.multiplier}</b>, {next.hints || 'no'} {next.hints === 1 ? 'hint' : 'hints'}
          {next.mystery && ', mystery tile'}
        </p>
      )}
    </Clipboard>
  );
}
