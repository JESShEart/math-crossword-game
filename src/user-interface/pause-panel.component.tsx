import {RUN_BOARDS} from '../engine/tuning';
import Clipboard from './clipboard.component';
import {clockText} from './clock';
import GameButton from './game-button.component';
import LcdClock from './lcd-clock.component';
import {pointsText} from './points';

interface IProps {
  readonly seconds: number;
  /** Which board of the run it is, counting from 0. */
  readonly board: number;
  /** The points from the run's earlier boards. */
  readonly earlier: number;
  readonly onResume: () => void;
  readonly onEnd: () => void;
}

export default function PausePanel({seconds, board, earlier, onResume, onEnd}: IProps) {
  return (
    <Clipboard
      title='Paused' label='Paused' onClose={onResume} picture={<LcdClock seconds={seconds} rushing={false}/>}
      subtitle={earlier > 0 && <>Board {board + 1} of {RUN_BOARDS.length} · Run so far: <b>{pointsText(earlier)}</b></>}
      buttons={
        <>
          <GameButton variant='plain' onClick={onEnd}>End run</GameButton>
          <GameButton variant='primary' onClick={onResume}>Resume</GameButton>
        </>
      }
    >
      <p>The clock is stopped at {clockText(seconds)}, and the board is put away until you&apos;re back.</p>
      <p>Your run is saved, so you can close the page and come back to it later.</p>
    </Clipboard>
  );
}
