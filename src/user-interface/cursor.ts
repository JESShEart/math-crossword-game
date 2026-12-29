/** The keyboard's cursor: a square on the board or a slot on the rack, and where each arrow key takes it. */
import {IPoint} from './layout';

export interface ISpot {
  readonly on: 'board' | 'rack';
  /** The blank or the slot. */
  readonly index: number;
}

/** A spot the cursor can go to, and its middle. */
export interface IPlace extends ISpot {
  readonly at: IPoint;
}

const ARROWS = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]} as const;
export type Arrow = keyof typeof ARROWS;
export const isArrow = (key: string): key is Arrow => key in ARROWS;

/** Which arrow leads off the board onto the rack, and which leads back. */
const CROSSING = {
  stacked: {board: 'ArrowDown', rack: 'ArrowUp'},
  sideways: {board: 'ArrowRight', rack: 'ArrowLeft'},
};
/**
 * How much a place's distance off to the side counts, against its distance along. Left and right look along
 * the same row first. Up and down go to the next row with anything in it, and the nearest place there. So no
 * row is ever jumped over, and every place can be reached.
 */
const ASIDE = {across: 10, upDown: 0.1};

/**
 * The next place that way, or undefined if there is none. It stays on the board, or on the rack, as long
 * as there is somewhere to go there.
 */
export function moveCursor(from: IPlace, arrow: Arrow, places: readonly IPlace[], sideways: boolean): IPlace | undefined {
  const [dx, dy] = ARROWS[arrow];
  const aside = dy ? ASIDE.upDown : ASIDE.across;
  const closest = (among: readonly IPlace[]) => {
    let best: IPlace | undefined;
    let bestCost = Infinity;
    for (const place of among) {
      const [x, y] = [place.at.x - from.at.x, place.at.y - from.at.y];
      const along = x * dx + y * dy;
      const cost = along + aside * Math.abs(x * dy + y * dx);
      if (along > 1 && cost < bestCost) {
        best = place;
        bestCost = cost;
      }
    }
    return best;
  };
  const crosses = CROSSING[sideways ? 'sideways' : 'stacked'][from.on] === arrow;
  const here = closest(places.filter(({on}) => on === from.on));
  return here ?? (crosses ? closest(places.filter(({on}) => on !== from.on)) : undefined);
}

/** The place nearest to a point. On a tie, the later one, so along the rack it moves on to the right. */
export function nearestPlace(places: readonly IPlace[], to: IPoint): IPlace | undefined {
  const distance = ({at}: IPlace) => Math.hypot(at.x - to.x, at.y - to.y);
  // half a pixel's difference is only rounding
  return places.reduce<IPlace | undefined>((best, place) => (!best || distance(place) < distance(best) + 0.5 ? place : best), undefined);
}
