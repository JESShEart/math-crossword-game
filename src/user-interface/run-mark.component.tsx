import {RUN_BOARDS} from '../engine/tuning';
import './run-mark.component.css';
import {tip} from './tooltip';

/** How far into the run this board is, as a dot for each board, and what the board's score is multiplied by. */
export default function RunMark({board}: {board: number}) {
  const {multiplier} = RUN_BOARDS[board];
  const place = `Board ${board + 1} of ${RUN_BOARDS.length}`;
  return (
    <div
      className='run-mark' role='img' aria-label={`${place}, score times ${multiplier}`}
      {...tip(`Everything you score on this board is multiplied by ${multiplier}.`, place)}
    >
      {RUN_BOARDS.map((_, k) => <i key={k} className={k < board ? 'done' : k === board ? 'now' : ''}/>)}
      <span>×{multiplier}</span>
    </div>
  );
}
