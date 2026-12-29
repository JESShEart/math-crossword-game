import {useEffect} from 'react';
import {IResult, runMedal, runTotal} from '../engine/run';
import {RUN_BOARDS} from '../engine/tuning';
import BestSticker from './best-sticker.component';
import CleanMark from './clean-mark.component';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';
import MedalPicture from './medal.component';
import {pointsText} from './points';
import './run-panel.component.css';
import {sounds} from './sound';

const NAMES = {gold: 'Gold medal', silver: 'Silver medal', bronze: 'Bronze medal'};

interface IProps {
  readonly results: readonly IResult[];
  /** Whether it earns XP. A board opened from the address doesn't. */
  readonly counts: boolean;
  /** Whether its total beats the player's best on this tier. */
  readonly newBest: boolean;
  readonly onClose: () => void;
}

/** The end of a run: what each board scored and whether it was clean, the total, and a medal if all the boards were cleared. */
export default function RunPanel({results, counts, newBest, onClose}: IProps) {
  const medal = runMedal(results);
  useEffect(() => { if (medal) { sounds.solved(); } }, [medal]);
  return (
    <Clipboard
      title={medal ? 'Run complete!' : 'Run finished'} label='Run finished'
      buttons={<GameButton variant='primary' onClick={onClose}>{counts ? 'Collect XP' : 'Home'}</GameButton>}
    >
      <dl className='run-lines'>
        {results.map(({board, cleanCount, points}) => (
          <div key={board} className='run-line'>
            <dt>
              Board {board + 1}
              {cleanCount === 8 && (
                <span className='run-clean'><svg viewBox='-12 -12 24 24' aria-hidden><CleanMark/></svg>Clean</span>
              )}
            </dt>
            <dd>{pointsText(points)}</dd>
          </div>
        ))}
        <div className='run-total'>
          <dt>Run total</dt>
          <dd>{pointsText(runTotal(results))}</dd>
        </div>
      </dl>
      {medal ? (
        <div className='run-medal'>
          <MedalPicture medal={medal}/>
          <strong>{NAMES[medal]}</strong>
        </div>
      ) : <p>Clear all {RUN_BOARDS.length} boards in one run to earn a medal.</p>}
      {newBest && <BestSticker/>}
    </Clipboard>
  );
}
