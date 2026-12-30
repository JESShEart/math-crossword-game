import {IPoint} from './layout';
import './lesson.component.css';

interface IProps {
  /** The middle of the tile to move, wherever it is now. */
  readonly from: IPoint;
  /** The middle of the square it goes on. */
  readonly to: IPoint;
  /** The side of one square. */
  readonly cell: number;
}

/** Darkens the table around the tutorial's square, and points to it from the tile, which CSS lifts above the dark. */
export default function LessonSpotlight({from, to, cell}: IProps) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  // it stops short of the tile and the square, and goes once the tile is nearly there
  const start = cell * 0.65;
  const end = distance - cell * 0.72;
  const head = cell * 0.3;
  const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
  const hole = cell * 1.2;
  const path = `M${start} 0H${end}M${end - head} ${-head * 0.8}L${end} 0L${end - head} ${head * 0.8}`;
  return (
    <>
      <div className='lesson-dark' style={{left: to.x - hole / 2, top: to.y - hole / 2, width: hole, height: hole}}/>
      {end - start > head && (
        <svg className='lesson-arrow' style={{fontSize: cell}} aria-hidden>
          <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
            <path className='lesson-arrow-edge' d={path}/>
            <path d={path}/>
          </g>
        </svg>
      )}
    </>
  );
}
