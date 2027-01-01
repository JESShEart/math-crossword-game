import {useEffect} from 'react';
import {IResult, runMedal, runTotal} from '../engine/run';
import {RUN_BOARDS, TIERS} from '../engine/tuning';
import BestSticker from './best-sticker.component';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';
import MedalPicture from './medal.component';
import {pointsText} from './points';
import './run-panel.component.css';
import {sounds} from './sound';
import Stamp from './stamp.component';
import {tip} from './tooltip';

const NAMES = {gold: 'Gold medal', silver: 'Silver medal', bronze: 'Bronze medal'};

interface IProps {
  readonly results: readonly IResult[];
  readonly tier: number;
  /** Whether it earns XP. A board opened from the address doesn't. */
  readonly counts: boolean;
  /** Whether its total beats the player's best on this tier. */
  readonly newBest: boolean;
  readonly onClose: () => void;
}

/** The end of a run: its tier, what each board scored and whether it was clean, the total, and a medal if all were cleared. */
export default function RunPanel({results, tier, counts, newBest, onClose}: IProps) {
  const medal = runMedal(results);
  useEffect(() => { if (medal) { sounds.medal(); } }, [medal]);
  return (
    <Clipboard
      title={medal ? 'Run complete!' : 'Run finished'} label='Run finished'
      subtitle={TIERS[tier].name}
      sticker={newBest && <BestSticker/>}
      buttons={<GameButton variant='primary' onClick={onClose}>{counts ? 'Collect XP' : 'Home'}</GameButton>}
    >
      <dl className='run-lines'>
        {results.map(({board, cleanCount, points}) => (
          <div key={board} className='run-line'>
            <dt>
              Board {board + 1}
              {cleanCount === 8 && <Stamp className='run-stamp' silent>CLEAN!</Stamp>}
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
          <span role='img' aria-label={NAMES[medal]} {...tip(NAMES[medal])}><MedalPicture medal={medal}/></span>
        </div>
      ) : <p>Clear all {RUN_BOARDS.length} boards in one run to earn a medal.</p>}
    </Clipboard>
  );
}
