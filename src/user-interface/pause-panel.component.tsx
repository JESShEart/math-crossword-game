import Clipboard from './clipboard.component';
import GameButton from './game-button.component';

export default function PausePanel({time, onResume}: {time: string; onResume: () => void}) {
  return (
    <Clipboard
      title='Paused' label='Paused' onClose={onResume}
      buttons={<GameButton variant='primary' onClick={onResume}>Resume</GameButton>}
    >
      <p>The clock is stopped at {time}, and the board is put away until you&apos;re back.</p>
    </Clipboard>
  );
}
