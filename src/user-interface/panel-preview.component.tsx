import {IScore} from '../engine/game';
import {IResult} from '../engine/run';
import {FRUIT_POINTS, RUN_BOARDS} from '../engine/tuning';
import {IPreview, RUN_PREVIEWS} from './panelPreviews';
import RunPanel from './run-panel.component';
import ScorePanel from './score-panel.component';

const SECONDS = 154;
const TIME_POINTS = 807;

/** A made-up score. A board that isn't clean has lost its most valuable fruit. */
function sampleScore(cleanCount: number, board: number): IScore {
  const clean = cleanCount * RUN_BOARDS[board].clean;
  const fruits = cleanCount === 8 ? RUN_BOARDS[board].fruits : RUN_BOARDS[board].fruits.slice(0, -1);
  const fruit = fruits.reduce((sum, won) => sum + FRUIT_POINTS[won], 0);
  return {cleanCount, clean, fruits, fruit, time: TIME_POINTS, total: clean + fruit + TIME_POINTS};
}

/** A scorecard or the end of a run with made-up scores, opened from the developer tools. Any button closes it, and nothing is saved. */
export default function PanelPreview({preview, onClose}: {preview: IPreview; onClose: () => void}) {
  const {clean, newBest = false} = preview;
  const scores = clean.map(sampleScore);
  if (RUN_PREVIEWS.includes(preview)) {
    const results = scores.map(({cleanCount, total}, board): IResult => ({board, cleanCount, points: total}));
    return <RunPanel results={results} tier={0} counts newBest={newBest} onClose={onClose}/>;
  }
  const board = clean.length - 1;
  return (
    <ScorePanel
      score={scores[board]} tier={0} board={board} earlier={scores.slice(0, board).reduce((sum, {total}) => sum + total, 0)}
      seconds={SECONDS} penalty={0} counted={false} onNext={onClose} onFinish={onClose}
    />
  );
}
