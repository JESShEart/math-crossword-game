import {useState} from 'react';
import {Fruit} from '../engine/tuning';
import {IPoint} from './layout';
import StickerPicture from './sticker-picture.component';

interface IProps {
  readonly fruit: Fruit;
  /** Whether a tile is on the square. One being dragged off doesn't count. */
  readonly covered: boolean;
  /** Whether the fruit is lost. It gets squashed. */
  readonly lost: boolean;
  /** The middle of where a tile goes. */
  readonly slot: IPoint & {readonly scale: number};
  /** The middle of the square itself. */
  readonly corner: IPoint;
  readonly cell: number;
}

/** The fruit on a square. It makes way for a tile by shrinking into the corner. */
export default function Sticker({fruit, covered, lost, slot, corner, cell}: IProps) {
  // squashed on an earlier visit, so there is nothing left to see
  const [gone] = useState(lost);
  if (gone) { return null; }
  const at = covered ? {x: corner.x + cell * 0.32, y: corner.y + cell * 0.32} : slot;
  const scale = covered ? 0.44 : 0.74 * slot.scale;
  return (
    <svg
      className={`sticker ${lost ? 'sticker--lost' : ''}`} data-fruit={fruit} viewBox='0 0 100 100' width={cell} height={cell}
      style={{transform: `translate(${at.x - cell / 2}px, ${at.y - cell / 2}px) scale(${scale})`}} aria-hidden
    >
      <StickerPicture fruit={fruit} lost={lost}/>
    </svg>
  );
}
