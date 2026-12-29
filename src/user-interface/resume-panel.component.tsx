import {IRun, isCleared, runTotal} from '../engine/run';
import {TIERS} from '../engine/tuning';
import Clipboard from './clipboard.component';
import GameButton from './game-button.component';
import RunMark from './run-mark.component';
import RunProgress from './run-progress.component';

interface IProps {
  readonly run: IRun;
  readonly onResume: () => void;
  readonly onEnd: () => void;
}

/** Offers a run left part way: go on with it, or end it and collect its XP. One or the other, so it can't be closed. */
export default function ResumePanel({run, onResume, onEnd}: IProps) {
  const {board, results, puzzle} = run;
  // a cleared board is behind you: the next one is waiting
  const next = isCleared(run) ? board + 1 : board;
  return (
    <Clipboard
      title='Run in progress' label='Run in progress'
      subtitle={<RunProgress board={next} points={runTotal(results)}/>}
      picture={<div className='run-mark-large'><RunMark board={next}/></div>}
      buttons={
        <>
          <GameButton variant='plain' onClick={onEnd}>End run</GameButton>
          <GameButton variant='primary' onClick={onResume}>Resume</GameButton>
        </>
      }
    >
      <p>Your run on <b>{TIERS[puzzle.tier].name}</b> is saved.</p>
      <p>Pick up where you left off, or end it {results.length > 0 ? 'and collect your XP' : 'to start another'}.</p>
    </Clipboard>
  );
}
