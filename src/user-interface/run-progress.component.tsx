import {RUN_BOARDS} from '../engine/tuning';
import {pointsText} from './points';

interface IProps {
  /** Which board of the run it is, counting from 0. */
  readonly board: number;
  /** The run's score so far. Left out while it's 0. */
  readonly points: number;
}

/** Where a run has got to, in words. It goes under the title of every panel about a run in play, so they all say the same. */
export default function RunProgress({board, points}: IProps) {
  return (
    <>
      Board {board + 1} of {RUN_BOARDS.length}
      {points > 0 && <> · Run so far: <b>{pointsText(points)}</b></>}
    </>
  );
}
