import {useEffect} from 'react';
import {IResult, runClean, runMedal, runTotal} from '../engine/run';
import {MEDAL_CLEAN, RUN_BOARDS} from '../engine/tuning';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';
import MedalPicture from './medal.component';
import './run-panel.component.css';
import {sounds} from './sound';

const NAMES = {gold: 'Gold medal', silver: 'Silver medal', bronze: 'Bronze medal'};
const NEXT_MEDAL = {
  gold: '',
  silver: `Gold takes ${MEDAL_CLEAN.gold}.`,
  bronze: `Silver takes ${MEDAL_CLEAN.silver}.`,
};

interface IProps {
  readonly results: readonly IResult[];
  /** Whether it earns XP. A board opened from the address doesn't. */
  readonly counts: boolean;
  readonly onClose: () => void;
}

/** The end of a run: what each board scored, the total, and a medal if all the boards were cleared. */
export default function RunPanel({results, counts, onClose}: IProps) {
  const medal = runMedal(results);
  useEffect(() => { if (medal) { sounds.solved(); } }, [medal]);
  return (
    <Clipboard
      title={medal ? 'Run complete!' : 'Run finished'} label='Run finished'
      buttons={<GameButton variant='primary' onClick={onClose}>{counts ? 'Collect XP' : 'Home'}</GameButton>}
    >
      <dl className='run-lines'>
        {results.map(({board, points}) => (
          <div key={board} className='run-line'>
            <dt>Board {board + 1}</dt><dd className='run-times'>×{RUN_BOARDS[board].multiplier}</dd><dd>{points}</dd>
          </div>
        ))}
        <div className='run-total'><dt>Run total</dt><dd>{runTotal(results)}</dd></div>
      </dl>
      {medal ? (
        <div className='run-medal'>
          <MedalPicture medal={medal}/>
          <div>
            <strong>{NAMES[medal]}</strong>
            {runClean(results)} of {results.length * 8} equations clean. {NEXT_MEDAL[medal]}
          </div>
        </div>
      ) : <p>Clear all {RUN_BOARDS.length} boards in one run to earn a medal.</p>}
    </Clipboard>
  );
}
