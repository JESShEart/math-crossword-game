import {RUN_BOARDS} from '../engine/tuning';
import ConfirmPanel from './confirm-panel.component';
import RunMark from './run-mark.component';
import RunProgress from './run-progress.component';

interface IProps {
  /** The board the run has got to, counting from 0. */
  readonly board: number;
  /** How many boards have been cleared. */
  readonly cleared: number;
  /** The points from those boards. */
  readonly points: number;
  readonly onConfirm: () => void;
  /** Goes back to the panel that asked. */
  readonly onCancel: () => void;
  /** Goes straight on with the run. */
  readonly onKeepPlaying: () => void;
}

/**
 * Asks before ending a run early. The label that ends it is short so the buttons fit in one row:
 * on two, a double tap on End run would land on it.
 */
export default function EndRunPanel({board, cleared, points, onConfirm, onCancel, onKeepPlaying}: IProps) {
  return (
    <ConfirmPanel
      title='End this run?' subtitle={<RunProgress board={board} points={points}/>} confirm='End it' discouraged
      onConfirm={onConfirm} onCancel={onCancel} onKeepPlaying={onKeepPlaying}
      picture={<div className='run-mark-large'><RunMark board={board}/></div>}
    >
      <p>
        {cleared > 0
          ? `You'll collect the XP from the ${cleared === 1 ? 'board' : `${cleared} boards`} you've cleared.`
          : "You haven't cleared a board yet, so it earns no XP."}
      </p>
      <p>You can&apos;t come back to it, and only a run of all {RUN_BOARDS.length} boards earns a medal.</p>
    </ConfirmPanel>
  );
}
