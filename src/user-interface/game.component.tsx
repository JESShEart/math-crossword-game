import {CSSProperties, PointerEvent, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {isSolved, judgeBoard, linesOf, lineStates} from '../engine/board';
import {Fruits} from '../engine/fruit';
import {GameAction, gameReducer, IGame, IScore, liveFruits, newGame, scoreGame} from '../engine/game';
import {IPuzzle} from '../engine/generator';
import {findHint} from '../engine/hint';
import {MYSTERY} from '../engine/mystery';
import {isLastBoard} from '../engine/run';
import {IEffort, IStats} from '../engine/stats';
import {RUN_BOARDS, TIERS} from '../engine/tuning';
import {retryLastTiles, tutorialLesson} from '../engine/tutorial';
import {IProgress} from '../save';
import Board from './board.component';
import BookButton from './book-button.component';
import {clockText, useClock, useRolling} from './clock';
import ConfirmPanel from './confirm-panel.component';
import {Arrow, IPlace, isArrow, ISpot, moveCursor, nearestPlace} from './cursor';
import {SQUASH_MS} from './fruit';
import GameButton from './game-button.component';
import './game.component.css';
import EndRunPanel from './end-run-panel.component';
import {inside, IPoint, layoutTable, nearest, squareCentre, TILE, tileSpot} from './layout';
import LcdClock from './lcd-clock.component';
import LessonCard from './lesson-card.component';
import './lesson.component.css';
import LessonSpotlight from './lesson-spotlight.component';
import {News, NewsPanel, TutorialDonePanel} from './lesson-panels.component';
import MathBook from './math-book.component';
import {reducedMotion} from './motion';
import {fullRack, moveToSlot, syncRack} from './rack';
import PauseClock from './pause-clock.component';
import PausePanel from './pause-panel.component';
import RunMark from './run-mark.component';
import ScorePanel from './score-panel.component';
import SoundButton from './sound-button.component';
import {sounds} from './sound';
import {studLook} from './studs';
import Sticker from './sticker.component';
import TierMark from './tier-mark.component';
import Title from './title.component';
import {tip} from './tooltip';

/** How close to a blank a tile must be let go, in squares. */
const REACH = 0.8;
/** How long a hint's cost flies to the clock. Clashing tiles are back in the rack by then too. */
const HINT_MS = 600;
/** A moment to see the finished board before the score covers it. */
const SCORE_DELAY_MS = 1500;
/** Before the tutorial's next card, so what the last move did can be seen. */
const LESSON_DELAY_MS = 1300;
/** Between one tile and the next as they are dealt. */
const DEAL_MS = 75;
/** A tile leans this many degrees at most as it's dragged, and straightens after resting this long. */
const MAX_TILT = 13;
const TILT_REST_MS = 70;
/** How far above its place a tile carried by keyboard is held, in squares, so what's under it can be seen. */
const CARRY_RAISE = 0.28;
/** The window counts as changing size until it has been still this long. */
const RESIZE_REST_MS = 150;
const MYSTERY_TIP = 'It turns into the number its row or column needs, once the other numbers are in.';

interface IDrag {
  readonly tile: number;
  readonly pointerId: number;
  /** From the pointer to the middle of the tile. */
  readonly grip: IPoint;
  readonly at: IPoint;
  /** How far it leans into the movement, in degrees. */
  readonly tilt: number;
}

/** Where the keyboard is, and the tile it's carrying. */
interface IKeys {
  readonly spot: ISpot;
  readonly carried?: {readonly tile: number; readonly from: ISpot};
}

/** Sends the hint's cost from the button to the clock, and shakes the clock when it lands. */
function flyCost(from: Element, clock: Element, text: string): void {
  if (reducedMotion()) { return; }
  const a = from.getBoundingClientRect();
  const b = clock.getBoundingClientRect();
  const chip = document.createElement('div');
  chip.className = 'cost-chip';
  chip.textContent = text;
  document.body.append(chip);
  const spot = (r: DOMRect, scale: number) => (
    `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) translate(-50%, -50%) scale(${scale})`
  );
  chip.animate([
    {transform: spot(a, 0.6), opacity: 0},
    {transform: spot(a, 1.5), opacity: 1, offset: 0.25},
    {transform: spot(b, 1), opacity: 1},
  ], {duration: HINT_MS, easing: 'ease-in', fill: 'forwards'}).onfinish = () => {
    chip.remove();
    clock.animate(
      [{transform: 'scale(1.3)'}, {transform: 'scale(1.18) rotate(-3deg)'}, {transform: 'scale(1.18) rotate(3deg)'}, {transform: 'none'}],
      {duration: 700, easing: 'ease-out'},
    );
  };
}

/** A "?", or the number it has turned into with a small "?" in the corner. A new key makes it flip over. */
function MysteryFace({number}: {number: number | null}) {
  return (
    <>
      <span key={number} className='mystery-number'>{number ?? '?'}</span>
      {number !== null && <i className='mystery-mark'>?</i>}
    </>
  );
}

interface IProps {
  readonly puzzle: IPuzzle;
  /** Which board of the run it is, counting from 0. */
  readonly board: number;
  readonly fruits: Fruits;
  /** The points from the run's earlier boards. */
  readonly earlier: number;
  /** For the math book. */
  readonly stats: IStats;
  /** Where a saved board had got to. Only read at the start. */
  readonly progress?: IProgress;
  /** Called after every move, and every second. */
  readonly onSave: (progress: IProgress) => void;
  /** Called once, as soon as the board is solved. */
  readonly onSolved: (score: IScore, effort: IEffort) => void;
  /** On to the run's next board, or on from the finished tutorial. */
  readonly onNext: () => void;
  /** Ends the run, or skips the tutorial. The player has already been asked. */
  readonly onEnd: () => void;
  /** Something to explain before this board starts. */
  readonly news?: News;
  readonly onNewsRead?: () => void;
  /** Walks the player through the board, with no clock, buttons or score, for the first time or once more. */
  readonly tutorial?: 'first' | 'again';
}

/** A solved board's score, and the time it was solved in, without what hints added. */
interface IFinal {
  readonly score: IScore;
  readonly seconds: number;
}

/** One board, from first tile to score. Give it a new key for each board. */
export default function Game({
  puzzle, board, fruits, earlier, stats, progress, onSave, onSolved, onNext, onEnd, news, onNewsRead, tutorial,
}: IProps) {
  const hintsAllowed = RUN_BOARDS[board].hints;
  const [game, setGame] = useState<IGame>(() => {
    const fresh = newGame(puzzle, hintsAllowed, fruits);
    if (!progress) { return fresh; }
    const {placement, history, pinned, spoiled, hintsUsed} = progress;
    return {...fresh, placement, history, pinned, spoiled, hintsUsed};
  });
  const [rack, setRack] = useState(() => progress?.rack ?? fullRack(puzzle.tiles.length));
  const [drag, setDrag] = useState<IDrag>();
  /** Set while the player is using the keyboard. */
  const [keys, setKeys] = useState<IKeys>();
  const [dealt, setDealt] = useState(() => (progress || reducedMotion() ? puzzle.tiles.length : 0));
  const [hinting, setHinting] = useState(false);
  const [paused, setPaused] = useState(false);
  /** Waiting for a yes or no, or reading the math book. The clock stops and the board is hidden, as when paused. */
  const [asking, setAsking] = useState<'hint' | 'end' | 'book'>();
  const [showScore, setShowScore] = useState(false);
  /** Whether the score has been counted up, so coming back to it doesn't start again. */
  const [counted, setCounted] = useState(false);
  const [final, setFinal] = useState<IFinal>();
  const [size, setSize] = useState({width: 0, height: 0});
  const tableRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const onTableRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const tiltTimer = useRef<number>(undefined);

  const {states, mystery} = useMemo(() => judgeBoard(puzzle, game.placement), [puzzle, game.placement]);
  const looks = useMemo(() => states.map((state, line) => studLook(state, game.spoiled[line])), [states, game.spoiled]);
  const mysteryLabel = mystery === null ? 'Mystery tile' : `Mystery tile, now ${mystery}`;
  const live = useMemo(() => liveFruits(game), [game]);
  const solved = isSolved(puzzle, game.placement);
  const stopped = !solved && (paused || !!asking || !!news);
  const allDealt = dealt === puzzle.tiles.length;
  const {hintSeconds} = TIERS[puzzle.tier];
  const running = useClock(!solved && !stopped && allDealt && !tutorial, progress?.seconds);
  const elapsed = final?.seconds ?? running;
  const penalty = game.hintsUsed * hintSeconds;
  const shownPenalty = useRolling(penalty);
  const rushing = shownPenalty !== penalty;
  const lesson = tutorial ? tutorialLesson(game) : undefined;
  /** The note of the last step whose cards were opened. */
  const [openedNote, setOpenedNote] = useState<string>();
  /** The titles of the cards that have been read. */
  const [readCards, setReadCards] = useState<readonly string[]>([]);
  /** The next thing to read before this step's move. */
  const card = lesson?.cards?.find(({title}) => !readCards.includes(title));
  const unread = !!card;

  const {placement, history, pinned, spoiled, hintsUsed} = game;
  const wholeSeconds = Math.floor(elapsed);
  const now = useMemo<IProgress>(
    () => ({placement, history, pinned, spoiled, hintsUsed, rack, seconds: wholeSeconds}),
    [placement, history, pinned, spoiled, hintsUsed, rack, wholeSeconds],
  );
  // a solved board is saved as a result instead
  useEffect(() => { if (!solved) { onSave(now); } }, [now, solved, onSave]);

  useLayoutEffect(() => {
    const table = tableRef.current!;
    let rest: number | undefined;
    const measure = () => {
      // set on the element itself, so it's there before anything moves
      table.dataset.resizing = '';
      window.clearTimeout(rest);
      rest = window.setTimeout(() => { delete table.dataset.resizing; }, RESIZE_REST_MS);
      setSize({width: table.clientWidth, height: table.clientHeight});
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => {
      observer.disconnect();
      window.clearTimeout(rest);
    };
  }, []);

  useEffect(() => {
    if (allDealt || paused || asking || news) { return undefined; }
    const timer = window.setTimeout(() => {
      sounds.deal();
      setDealt(dealt + 1);
    }, dealt ? DEAL_MS : 250);
    return () => window.clearTimeout(timer);
  }, [dealt, allDealt, paused, asking, news]);

  const nextNote = unread && allDealt ? lesson?.note : undefined;
  const firstNote = !history.length;
  useEffect(() => {
    if (!nextNote) { return undefined; }
    const timer = window.setTimeout(() => setOpenedNote(nextNote), firstNote ? 350 : LESSON_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [nextNote, firstNote]);

  // leaving the page pauses the game, so coming back shows the pause panel rather than a running clock
  useEffect(() => {
    if (solved || tutorial) { return undefined; }
    const onChange = () => {
      if (!document.hidden) { return; }
      setDrag(undefined);
      setKeys(undefined);
      // the book stays open, over the pause panel
      setAsking((before) => (before === 'book' ? before : undefined));
      setPaused(true);
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [solved, tutorial]);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(tiltTimer.current);
    };
  }, []);

  const layout = useMemo(() => layoutTable(size.width, size.height), [size]);
  /** The middle and size of a tile on each blank. */
  const blanks = useMemo(() => puzzle.blanks.map(([i, j]) => {
    const {dx, dy, scale} = tileSpot(puzzle.mods[i][j]);
    const centre = squareCentre(layout, i * 2, j * 2);
    return {x: centre.x + dx * layout.cell, y: centre.y + dy * layout.cell, scale};
  }), [layout, puzzle]);
  const later = (run: () => void, ms: number) => { timers.current.push(window.setTimeout(run, ms)); };

  /** Moves the game on, with the sounds that go with the change. */
  const step = (from: IGame, action: GameAction): IGame => {
    const next = gameReducer(from, action);
    if (next === from) { return from; }
    setGame(next);
    setRack((before) => syncRack(before, next.placement));
    const fruitCount = (g: IGame) => liveFruits(g).filter(Boolean).length;
    if (fruitCount(next) < fruitCount(from)) { later(sounds.squish, reducedMotion() ? 0 : SQUASH_MS); }
    const before = lineStates(puzzle, from.placement);
    const after = lineStates(puzzle, next.placement);
    const became = (state: string) => after.some((s, line) => s === state && before[line] !== state);
    if (isSolved(puzzle, next.placement)) {
      sounds.solved();
      const score = scoreGame(next, elapsed + next.hintsUsed * hintSeconds, board);
      setFinal({score, seconds: elapsed});
      onSolved(score, {seconds: elapsed, hintsUsed: next.hintsUsed});
      later(() => setShowScore(true), SCORE_DELAY_MS);
    } else if (became('bad')) {
      sounds.lineFalse();
    } else if (became('ok')) {
      sounds.lineTrue();
    }
    return next;
  };
  /** The one move the tutorial is asking for. */
  const onlyMove = lesson?.move;
  const onlyBlank = onlyMove?.blank;
  /** The same move, once its card has been read and it can be made. */
  const shownMove = allDealt && !unread ? onlyMove : undefined;
  /** The blanks a tile can go on. */
  const openBlanks = useMemo(() => (
    puzzle.blanks.map((_, blank) => blank).filter((blank) => !game.pinned.includes(blank) && (onlyBlank ?? blank) === blank)
  ), [puzzle, game.pinned, onlyBlank]);
  const act = (action: GameAction) => (hinting ? game : step(game, action));

  const targetFor = (at: IPoint) => {
    const blank = nearest(blanks, at, layout.cell * REACH);
    return blank !== undefined && openBlanks.includes(blank) ? blank : undefined;
  };
  const carried = keys?.carried;
  const heldTile = drag?.tile ?? carried?.tile;
  const target = drag ? targetFor(drag.at) : carried && keys.spot.on === 'board' ? keys.spot.index : undefined;
  const slotFor = (at: IPoint) => (inside(layout.rack, at) ? nearest(layout.slots.slice(0, puzzle.tiles.length), at, Infinity) : undefined);
  // over the rack, the other tiles make room to show where this one would go
  const draggedSlot = drag && target === undefined ? slotFor(drag.at) : undefined;
  const slot = carried && keys.spot.on === 'rack' ? keys.spot.index : draggedSlot;
  const shownRack = heldTile !== undefined && slot !== undefined ? moveToSlot(rack, heldTile, slot) : rack;

  const pointerSpot = (e: PointerEvent): IPoint => {
    const rect = tableRef.current!.getBoundingClientRect();
    return {x: e.clientX - rect.left, y: e.clientY - rect.top};
  };
  const homeOf = (tile: number): IPoint => {
    // still to be dealt: waiting off the right edge
    if (tile >= dealt) { return {x: layout.rack.x + size.width, y: layout.slots[tile].y}; }
    const blank = game.placement.indexOf(tile);
    return blank < 0 ? layout.slots[shownRack.slots.indexOf(tile)] : blanks[blank];
  };

  const onDown = (e: PointerEvent<HTMLElement>, tile: number) => {
    const busy = drag || hinting || solved || !allDealt || unread || (onlyMove && onlyMove.tile !== tile);
    if (e.button !== 0 || busy || game.pinned.includes(game.placement.indexOf(tile))) { return; }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pointer = pointerSpot(e);
    // one carried by keyboard is taken from where it's held, which is already a little raised
    const taken = keys && carried?.tile === tile;
    const home = taken ? carriedAt(keys.spot) : homeOf(tile);
    // under a finger, hold the tile higher so it can be seen
    const raise = e.pointerType === 'mouse' ? 0 : layout.cell * (0.75 - (taken ? CARRY_RAISE : 0));
    const grip = {x: home.x - pointer.x, y: home.y - pointer.y - raise};
    setDrag({tile, pointerId: e.pointerId, grip, at: {x: pointer.x + grip.x, y: pointer.y + grip.y}, tilt: 0});
    sounds.lift();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) { return; }
    const pointer = pointerSpot(e);
    const at = {x: pointer.x + drag.grip.x, y: pointer.y + drag.grip.y};
    const lean = drag.tilt * 0.75 + (at.x - drag.at.x) * 0.5;
    setDrag({...drag, at, tilt: Math.min(MAX_TILT, Math.max(-MAX_TILT, lean))});
    window.clearTimeout(tiltTimer.current);
    tiltTimer.current = window.setTimeout(() => setDrag((held) => held && {...held, tilt: 0}), TILT_REST_MS);
  };
  /** Puts a held tile on a blank or in a rack slot, or back where it was. Returns the game after it. */
  const putDown = (tile: number, spot?: ISpot): IGame => {
    if (spot?.on === 'board') {
      sounds.place();
      return act({type: 'place', tile, blank: spot.index});
    }
    sounds.rack();
    if (!spot || hinting) { return game; }
    const next = act({type: 'return', tile});
    setRack((before) => moveToSlot(before, tile, spot.index));
    return next;
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) { return; }
    setDrag(undefined);
    const pointer = pointerSpot(e);
    const at = {x: pointer.x + drag.grip.x, y: pointer.y + drag.grip.y};
    const {tile} = drag;
    const blank = targetFor(at);
    const to = slotFor(at) ?? slotFor(pointer);
    if (blank !== undefined) { putDown(tile, {on: 'board', index: blank}); } else {
      // anywhere else, the tile just goes back where it came from
      putDown(tile, to === undefined ? undefined : {on: 'rack', index: to});
    }
  };


  const onHint = () => {
    setAsking(undefined);
    const hint = findHint(puzzle, game.placement, game.pinned, liveFruits(game));
    if (!hint || hinting) { return; }
    setHinting(true);
    setDrag(undefined);
    flyCost(hintRef.current!, clockRef.current!, `+${clockText(hintSeconds)}`);
    const lifted = step(game, {type: 'hintLift', hint});
    if (hint.lift.length) { sounds.tumble(hint.lift.length); }
    later(() => {
      sounds.place();
      sounds.clockRush();
      step(lifted, {type: 'hintPlace', hint});
      setHinting(false);
    }, HINT_MS);
  };

  const onUndo = () => {
    if (act({type: 'undo'}) !== game) { sounds.rack(); }
  };

  /** Back to the tutorial's last two tiles, with the orange still to win. */
  const onRetry = () => {
    const before = retryLastTiles();
    setGame(before);
    setRack(syncRack(rack, before.placement));
    // so the same card waits its turn if the orange is lost again
    setOpenedNote(undefined);
    sounds.rack();
  };

  const hintsLeft = hintsAllowed - game.hintsUsed;
  const canUndo = !hinting && !solved && !!game.history.length;
  const canHint = !hinting && !solved && allDealt && hintsLeft > 0;

  const pointOf = ({on, index}: ISpot) => (on === 'board' ? blanks[index] : layout.slots[index]);
  const boardPlaces = openBlanks.map((index): IPlace => ({on: 'board', index, at: blanks[index]}));
  const rackPlaces = rack.slots.map((_, index): IPlace => ({on: 'rack', index, at: layout.slots[index]}));
  /** The places with a tile that can be picked up. */
  const tilePlaces = [
    ...boardPlaces.filter(({index}) => game.placement[index] !== null), ...rackPlaces.filter(({index}) => rack.slots[index] !== null),
  ];
  const samePlace = (a: ISpot, b: ISpot) => a.on === b.on && a.index === b.index;
  /** Where the cursor is. If the tile there has gone, as after an undo, it's on the nearest one instead. */
  const cursor = keys && (carried || tilePlaces.some((place) => samePlace(place, keys.spot))
    ? keys.spot : nearestPlace(tilePlaces, pointOf(keys.spot)));
  /** Where a tile carried by keyboard is held. */
  const carriedAt = (spot: ISpot): IPoint => {
    const {x, y} = pointOf(spot);
    return {x, y: y - layout.cell * CARRY_RAISE};
  };

  const onArrow = (key: Arrow) => {
    // so Space goes to the tiles, not to the button pressed last, and Tab goes on from here to Undo and Hint
    onTableRef.current?.focus({preventScroll: true});
    if (!cursor) {
      // the first press only shows where the cursor is
      const onRack = tilePlaces.filter(({on}) => on === 'rack');
      const start = onRack.find(({index}) => rack.slots[index] === onlyMove?.tile) ?? onRack[0] ?? tilePlaces[0];
      if (start) { setKeys({spot: start}); }
      return;
    }
    // with a tile in hand it can go anywhere the tile can
    const places = carried ? [...boardPlaces, ...rackPlaces] : tilePlaces;
    const next = moveCursor({...cursor, at: pointOf(cursor)}, key, places, layout.sideways);
    if (next) { setKeys({carried, spot: next}); }
  };

  const pickUp = (spot: ISpot) => {
    const tile = spot.on === 'board' ? game.placement[spot.index] : rack.slots[spot.index];
    const pinnedHere = spot.on === 'board' && game.pinned.includes(spot.index);
    if (tile === null || pinnedHere || (onlyMove && onlyMove.tile !== tile)) { return; }
    sounds.lift();
    // from the rack, straight on to the board as an arrow would, but only to an empty square if there is one,
    // so pressing again can't push a tile off
    const empty = boardPlaces.filter(({index}) => game.placement[index] === null);
    const to = spot.on === 'rack' ? moveCursor(
      {...spot, at: pointOf(spot)}, layout.sideways ? 'ArrowLeft' : 'ArrowUp', empty.length ? empty : boardPlaces, layout.sideways,
    ) : undefined;
    setKeys({spot: to ?? spot, carried: {tile, from: spot}});
  };

  const onSpace = (spot: ISpot) => {
    if (!carried) {
      pickUp(spot);
      return;
    }
    const next = putDown(carried.tile, spot);
    // a tile from the rack is usually followed by another
    const {slots} = syncRack(rack, next.placement);
    const waiting = carried.from.on === 'rack' && spot.on === 'board'
      ? nearestPlace(rackPlaces.filter(({index}) => slots[index] !== null), pointOf(carried.from)) : undefined;
    setKeys({spot: waiting ?? spot});
  };

  const onKey = (e: KeyboardEvent) => {
    if (stopped || solved || hinting || drag || !allDealt || unread || e.altKey) { return; }
    const letter = e.key.toLowerCase();
    if (letter === 'z' && !tutorial) {
      // Ctrl+Z and ⌘Z too, out of habit
      if (canUndo && !carried && !e.shiftKey) { onUndo(); }
      return;
    }
    if (e.ctrlKey || e.metaKey) { return; }
    if (isArrow(e.key)) {
      e.preventDefault();
      onArrow(e.key);
    } else if (e.repeat) {
      return;
    } else if (e.key === ' ' || e.key === 'Enter') {
      // a button with focus is pressed instead
      if (!cursor || document.activeElement?.matches('button, a')) { return; }
      e.preventDefault();
      onSpace(cursor);
    } else if (e.key === 'Escape') {
      if (carried) {
        putDown(carried.tile);
        setKeys({spot: carried.from});
      } else if (!tutorial) { setPaused(true); }
    } else if (e.key === 'Tab') {
      setKeys(undefined);
    } else if (letter === 'h' && !tutorial && canHint && !carried) { setAsking('hint'); }
  };
  // Attached again after every render, so it always sees the latest game. It also means a key that closes a
  // panel isn't then taken as a key for the game.
  useEffect(() => {
    // the mouse or a finger takes over
    const onPointer = () => setKeys(undefined);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  });

  const tileSize = layout.cell * TILE;
  /** Where a tile is now, in its place or in the player's hand. */
  const spotOf = (tile: number) => (heldTile !== tile ? homeOf(tile) : drag ? drag.at : carriedAt(keys!.spot));
  const cursorSize = cursor?.on === 'board' ? tileSize * blanks[cursor.index].scale : layout.slotSize * TILE;
  const box = ({x, y, width, height}: {x: number; y: number; width: number; height: number}) => ({left: x, top: y, width, height});

  return (
    <>
      <main
        ref={tableRef} data-dealt={allDealt}
        className={`table ${stopped ? 'table--hidden' : ''} ${layout.sideways ? 'table--sideways' : ''}`}
      >
        <header className='top-bar' style={box(layout.bar)}>
          <div className='top-left'><Title/>{!tutorial && <><TierMark tier={puzzle.tier}/><RunMark board={board}/></>}</div>
          {tutorial ? <span/> : (
            <PauseClock
              ref={clockRef} seconds={elapsed + shownPenalty} rushing={rushing} blinking={stopped}
              disabled={solved || hinting} onPause={() => setPaused(true)}
            />
          )}
          <div className='top-right'>
            {tutorial
              ? <GameButton onClick={onEnd} disabled={solved}>Skip</GameButton>
              : <BookButton disabled={solved || hinting} onClick={() => setAsking('book')}/>}
            <SoundButton/>
          </div>
        </header>
        {size.width > 0 && (
          <div ref={onTableRef} className='on-table' role='group' aria-label='Board and tiles' tabIndex={-1}>
            <Board
              puzzle={puzzle} fruits={live} layout={layout} looks={looks} target={target}
              open={heldTile !== undefined && !shownMove ? openBlanks : undefined}
            />
            <div className='rack' style={box(layout.rack)}>
              {layout.slots.map((slot, k) => (
                <div
                  key={k} className='rack-slot'
                  style={{
                    left: slot.x - layout.rack.x, top: slot.y - layout.rack.y,
                    width: layout.slotSize * TILE, height: layout.slotSize * TILE,
                  }}
                />
              ))}
            </div>
            {shownMove && <LessonSpotlight from={spotOf(shownMove.tile)} to={blanks[shownMove.blank]} cell={layout.cell}/>}
            {puzzle.tiles.map((value, tile) => {
              const held = heldTile === tile;
              const blank = game.placement.indexOf(tile);
              const at = spotOf(tile);
              const scale = held ? 1.14 : blank < 0 ? layout.slotSize / layout.cell : blanks[blank].scale;
              const wrong = blank >= 0 && linesOf(puzzle, blank).some((line) => states[line] === 'bad');
              const wave = blank >= 0 ? puzzle.blanks[blank][0] * 2 + puzzle.blanks[blank][1] * 2 : 0;
              const pinned = blank >= 0 && game.pinned.includes(blank);
              const isMystery = value === MYSTERY;
              return (
                <div
                  key={tile} data-tile={tile} role='img' aria-label={isMystery ? mysteryLabel : `Tile ${value}`}
                  className={[
                    'tile', held && 'tile--held', held && carried && 'tile--carried',
                    !held && blank >= 0 && 'tile--placed', !held && wrong && 'tile--wrong',
                    pinned && 'tile--pinned', solved && 'tile--solved', shownMove?.tile === tile && 'tile--wanted',
                  ].filter(Boolean).join(' ')}
                  style={{
                    width: tileSize, height: tileSize, fontSize: layout.cell * 0.47,
                    transform: `translate(${at.x - tileSize / 2}px, ${at.y - tileSize / 2}px) scale(${scale})`,
                  }}
                  onPointerDown={(e) => onDown(e, tile)} onPointerMove={onMove} onPointerUp={onUp}
                  onPointerCancel={() => setDrag(undefined)}
                  {...(isMystery ? tip(MYSTERY_TIP, 'Mystery tile') : {})}
                  {...(pinned ? tip('Placed by a hint, so it stays here.') : {})}
                >
                  <div
                    className={`tile-face ${isMystery ? 'tile-face--mystery' : ''}`}
                    style={{rotate: `${held && drag ? drag.tilt : 0}deg`, '--wave': wave} as CSSProperties}
                  >
                    {isMystery ? <MysteryFace number={mystery}/> : value}
                  </div>
                </div>
              );
            })}
            {cursor && !carried && !solved && (
              <div
                className='key-cursor' data-on={cursor.on} data-index={cursor.index} aria-hidden
                style={{
                  width: cursorSize, height: cursorSize,
                  left: pointOf(cursor).x, top: pointOf(cursor).y,
                }}
              />
            )}
            {fruits.map((fruit, blank) => fruit && (
              <Sticker
                key={blank} fruit={fruit} covered={game.placement[blank] !== null && game.placement[blank] !== heldTile}
                lost={!live[blank]}
                slot={blanks[blank]} corner={squareCentre(layout, puzzle.blanks[blank][0] * 2, puzzle.blanks[blank][1] * 2)}
                cell={layout.cell}
              />
            ))}
            {states.map((state, line) => {
              if (state !== 'ok') { return null; }
              const isRow = line < 4;
              const start = squareCentre(layout, isRow ? line * 2 : 0, isRow ? 0 : (line - 4) * 2);
              const long = layout.cell * 7;
              return (
                <div
                  key={line} className={`glint ${isRow ? '' : 'glint--column'}`}
                  style={{
                    left: start.x - layout.cell / 2, top: start.y - layout.cell / 2,
                    width: isRow ? long : layout.cell, height: isRow ? layout.cell : long,
                  }}
                />
              );
            })}
            {lesson && !unread && (
              <div
                className={`lesson-note ${lesson.cards ? 'lesson-note--read' : ''}`} role='status'
                style={{
                  ...box(layout.actions),
                  '--from-x': `${size.width / 2 - layout.actions.x - layout.actions.width / 2}px`,
                  '--from-y': `${size.height / 2 - layout.actions.y - layout.actions.height / 2}px`,
                } as CSSProperties}
              >
                <p key={lesson.note}>{lesson.note}</p>
              </div>
            )}
            {!tutorial && <div className='actions' style={box(layout.actions)}>
              <GameButton onClick={onUndo} disabled={!canUndo}>Undo</GameButton>
              <GameButton
                ref={hintRef} variant='primary' onClick={() => setAsking('hint')}
                disabled={!canHint}
                {...(hintsAllowed === 0 ? tip('This board has no hints.') : tip(
                  `Sends back any tiles that can't stay, then places one for you. Adds ${clockText(hintSeconds)} to the clock.`,
                  `${hintsLeft} of ${hintsAllowed} hints left`,
                ))}
              >
                Hint
                <span className='hint-pips' aria-label={`${hintsLeft} left`}>
                  {Array.from({length: hintsAllowed}, (_, k) => <i key={k} className={k < hintsLeft ? 'on' : ''}/>)}
                </span>
              </GameButton>
            </div>}
          </div>
        )}
      </main>

      {news && <NewsPanel key={news} news={news} onClose={() => onNewsRead?.()}/>}
      {paused && !asking && !news && (
        <PausePanel
          seconds={elapsed + penalty} board={board} earlier={earlier}
          onResume={() => setPaused(false)} onEnd={() => setAsking('end')}
        />
      )}
      {asking === 'book' && <MathBook stats={stats} onClose={() => setAsking(undefined)}/>}
      {asking === 'end' && (
        <EndRunPanel
          board={board} cleared={solved ? board + 1 : board} points={earlier + (final?.score.total ?? 0)}
          onConfirm={onEnd} onCancel={() => setAsking(undefined)}
          onKeepPlaying={() => {
            // asked from the scorecard, going on means the next board
            if (solved) { onNext(); } else {
              setAsking(undefined);
              setPaused(false);
            }
          }}
        />
      )}
      {asking === 'hint' && (
        <ConfirmPanel
          title='Use a hint?' confirm='Use a hint' onConfirm={onHint} onCancel={() => setAsking(undefined)}
          picture={
            <div className='clipboard-cost-clock'>
              <span className='clipboard-plus'>+</span><LcdClock seconds={hintSeconds} rushing/>
            </div>
          }
        >
          <p>Any tiles that can&apos;t stay go back to your rack, and one is placed for you. This can&apos;t be undone.</p>
          <p>
            It adds <span className='clipboard-cost'>+{clockText(hintSeconds)}</span> to the clock.
            You have {hintsLeft} of {hintsAllowed} left on this board.
          </p>
        </ConfirmPanel>
      )}
      {card && openedNote === lesson?.note && (
        <LessonCard
          key={card.title} title={card.title} picture={card.picture} math={card.math}
          onClose={() => setReadCards([...readCards, card.title])} onRetry={card.retry ? onRetry : undefined}
        >
          <p>{card.text}</p>
        </LessonCard>
      )}
      {tutorial && showScore && <TutorialDonePanel isFirst={tutorial === 'first'} onClose={onNext}/>}
      {!tutorial && showScore && final && !asking && (
        <ScorePanel
          score={final.score} tier={puzzle.tier} board={board} earlier={earlier} seconds={elapsed + penalty} penalty={penalty}
          counted={counted} onNext={onNext}
          onFinish={() => {
            if (isLastBoard(board)) { onEnd(); } else {
              setCounted(true);
              setAsking('end');
            }
          }}
        />
      )}
    </>
  );
}
