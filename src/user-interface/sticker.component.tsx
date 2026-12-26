import {IPoint} from './layout';

/** A 14-pointed burst around (50, 50). */
const BURST = `M${Array.from({length: 28}, (_, k) => {
  const angle = (k * Math.PI) / 14;
  const radius = k % 2 ? 38 : 47;
  return `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(50 - radius * Math.cos(angle)).toFixed(1)}`;
}).join('L')}Z`;

interface IProps {
  readonly bonus: number;
  /** Whether a tile is on the square. One being dragged off doesn't count. */
  readonly covered: boolean;
  /** Whether the bonus is lost. The sticker floats up and pops. */
  readonly lost: boolean;
  /** The middle of where a tile goes. */
  readonly slot: IPoint & {readonly scale: number};
  /** The middle of the square itself. */
  readonly corner: IPoint;
  readonly cell: number;
}

/** The ×2 or ×3 on a bonus square. It makes way for a tile by shrinking into the corner. */
export default function Sticker({bonus, covered, lost, slot, corner, cell}: IProps) {
  const at = covered ? {x: corner.x + cell * 0.34, y: corner.y + cell * 0.34} : slot;
  const scale = covered ? 0.46 : 0.74 * slot.scale;
  return (
    <svg
      className={`sticker sticker--x${bonus} ${lost ? 'sticker--lost' : ''}`} viewBox='0 0 100 100' width={cell} height={cell}
      style={{transform: `translate(${at.x - cell / 2}px, ${at.y - cell / 2}px) scale(${scale})`}} aria-hidden
    >
      <g>
        <path d={BURST}/>
        <text x='50' y='64'>×{bonus}</text>
      </g>
    </svg>
  );
}
