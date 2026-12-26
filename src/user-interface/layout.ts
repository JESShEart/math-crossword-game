import {Mod} from '../engine/equation';

/**
 * Where everything on the table goes, for a table of a given size. Tiles are moved by these numbers,
 * so a tile slides between the rack and the board whatever sent it there.
 */
export interface IPoint {
  readonly x: number;
  readonly y: number;
}

export interface IBox extends IPoint {
  readonly width: number;
  readonly height: number;
}

export interface ILayout {
  /** The side of one square. */
  readonly cell: number;
  readonly board: IBox;
  /** The width of the frame around the squares, where the line studs sit. */
  readonly frame: number;
  readonly rack: IBox;
  /** The middle of each rack slot. */
  readonly slots: readonly IPoint[];
  readonly slotSize: number;
  readonly actions: IBox;
}

const SQUARES = 7;
const FRAME = 0.6;
const BOARD = SQUARES + 2 * FRAME;
const MARGIN = 8;
const GAP = 12;
/** Room for the buttons: one row, or two where they don't fit side by side. */
const ACTIONS = 58;
const ACTIONS_WRAPPED = 108;
const ACTIONS_WIDTH = 350;
const MAX_CELL = 96;
const SLOTS = 8;

/** A tile's side, as a share of its square. */
export const TILE = 0.88;

export function layoutTable(width: number, height: number): ILayout {
  // a phone on its side: too short to stack, so the rack goes beside the board
  const beside = height < 460 && width > height * 1.3;
  const columns = beside ? SLOTS / 2 : SLOTS;
  const rows = SLOTS / columns;
  const actionsHeight = beside || width < ACTIONS_WIDTH ? ACTIONS_WRAPPED : ACTIONS;
  const cell = Math.max(24, Math.min(
    MAX_CELL,
    beside ? (height - 2 * MARGIN) / BOARD : (width - 2 * MARGIN) / BOARD,
    beside ? (width * 0.55) / BOARD : (height - actionsHeight - 2 * GAP - MARGIN) / (BOARD + 1.3),
  ));
  const side = cell * BOARD;
  const rackRoom = beside ? width - side - 3 * MARGIN - GAP : width - 2 * MARGIN;
  const slotSize = Math.min(cell * (beside ? 1.2 : 1), rackRoom / (columns + 0.5));
  const rackSize = {width: slotSize * (columns + 0.5), height: slotSize * (rows + 0.3)};

  const total = beside ? side : side + rackSize.height + actionsHeight + 2 * GAP;
  const top = Math.max(0, (height - total) / 2);
  const board = {x: beside ? MARGIN * 2 : (width - side) / 2, y: top, width: side, height: side};
  const right = board.x + side + GAP;
  const rackX = beside ? right + (width - right - MARGIN - rackSize.width) / 2 : (width - rackSize.width) / 2;
  const rackY = beside ? top + (side - rackSize.height - GAP - actionsHeight) / 2 : top + side + GAP;
  const rack = {x: rackX, y: rackY, ...rackSize};
  return {
    cell, board, rack, slotSize,
    frame: cell * FRAME,
    slots: Array.from({length: SLOTS}, (_, k) => ({
      x: rack.x + slotSize * (0.75 + (k % columns)),
      y: rack.y + slotSize * (0.62 + Math.floor(k / columns)),
    })),
    actions: {
      x: beside ? right : 0,
      y: rack.y + rack.height + GAP,
      width: beside ? width - right - MARGIN : width,
      height: actionsHeight,
    },
  };
}

/** The middle of a square, by its row and column on the 7×7 board. */
export function squareCentre({board, frame, cell}: ILayout, row: number, column: number): IPoint {
  return {x: board.x + frame + (column + 0.5) * cell, y: board.y + frame + (row + 0.5) * cell};
}

/**
 * Where a tile sits in a blank, in squares from the middle, and its size. Beside a power or under a
 * root it is smaller and moved over, leaving room for the ² or the √.
 */
export function tileSpot(mod: Mod): {readonly dx: number; readonly dy: number; readonly scale: number} {
  if (mod === 'root') { return {dx: 0.1, dy: 0.08, scale: 0.77}; }
  return mod ? {dx: -0.1, dy: 0.08, scale: 0.77} : {dx: 0, dy: 0, scale: 1};
}

/** The nearest of these points, if it's within reach. Generous, so a drop needn't be exact. */
export function nearest(points: readonly IPoint[], at: IPoint, reach: number): number | undefined {
  let best: number | undefined;
  let bestDistance = reach;
  points.forEach((point, index) => {
    const distance = Math.hypot(point.x - at.x, point.y - at.y);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

export const inside = (box: IBox, at: IPoint): boolean => (
  at.x >= box.x && at.x <= box.x + box.width && at.y >= box.y && at.y <= box.y + box.height
);
