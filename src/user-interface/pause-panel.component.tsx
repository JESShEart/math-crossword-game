import Clipboard from './clipboard.component';
import {clockText} from './clock';
import GameButton from './game-button.component';
import LcdClock from './lcd-clock.component';

export default function PausePanel({seconds, onResume}: {seconds: number; onResume: () => void}) {
  return (
    <Clipboard
      title='Paused' label='Paused' onClose={onResume} picture={<LcdClock seconds={seconds} rushing={false}/>}
      buttons={<GameButton variant='primary' onClick={onResume}>Resume</GameButton>}
    >
      <p>The clock is stopped at {clockText(seconds)}, and the board is put away until you&apos;re back.</p>
    </Clipboard>
  );
}
