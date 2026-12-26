import {PointerEvent, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {isSolved, linesOf, lineStates} from '../engine/board';
import {Bonuses} from '../engine/bonus';
import {MODS} from '../engine/equation';
import {GameAction, gameReducer, IGame, newGame, scoreGame} from '../engine/game';
import {IPuzzle} from '../engine/generator';
import {findHint} from '../engine/hint';
import {TIERS} from '../engine/tuning';
import {GAME_NAME} from '../name';
import Board from './board.component';
import {clockText, useClock, useRolling} from './clock';
import GameButton from './game-button.component';
import './game.component.css';
import {inside, IPoint, layoutTable, nearest, squareCentre} from './layout';
import {reducedMotion} from './motion';
import PausePanel from './pause-panel.component';
import ScorePanel from './score-panel.component';
import {isMuted, setMuted, sounds} from './sound';
import {studLook} from './studs';
import {tip} from './tooltip';

/** A tile's side, as a share of its square. */
const TILE = 0.88;
/** How close to a blank a tile must be let go, in squares. */
const REACH = 0.8;
/** How long a hint's cost flies to the clock. Clashing tiles are back in the rack by then too. */
const HINT_MS = 600;
/** A moment to see the finished board before the score covers it. */
const SCORE_DELAY_MS = 1300;

interface IDrag {
  readonly tile: number;
  readonly pointerId: number;
  /** From the pointer to the middle of the tile. */
  readonly grip: IPoint;
  readonly at: IPoint;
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

interface IProps {
  readonly puzzle: IPuzzle;
  readonly hintsAllowed: number;
  readonly bonuses: Bonuses;
  readonly onNewBoard: () => void;
}

/** One board, from first tile to score. Give it a new key for each board. */
export default function Game({puzzle, hintsAllowed, bonuses, onNewBoard}: IProps) {
  const [game, setGame] = useState(() => newGame(puzzle, hintsAllowed, bonuses));
  const [drag, setDrag] = useState<IDrag>();
  const [hinting, setHinting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showScore, setShowScore] = useState(false);
  const [mute, setMute] = useState(isMuted);
  const [size, setSize] = useState({width: 0, height: 0});
  const tableRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);

  const states = useMemo(() => lineStates(puzzle, game.placement), [puzzle, game.placement]);
  const looks = useMemo(() => states.map((state, line) => studLook(state, game.spoiled[line])), [states, game.spoiled]);
  const solved = isSolved(puzzle, game.placement);
  const {hintSeconds} = TIERS[puzzle.tier];
  const elapsed = useClock(!solved && !paused);
  const penalty = game.hintsUsed * hintSeconds;
  const shownPenalty = useRolling(penalty);
  const rushing = shownPenalty !== penalty;

  useLayoutEffect(() => {
    const table = tableRef.current!;
    const measure = () => setSize({width: table.clientWidth, height: table.clientHeight});
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
  }, []);

  // leaving the page pauses the game, so coming back shows the pause panel rather than a running clock
  useEffect(() => {
    if (solved) { return undefined; }
    const onChange = () => {
      if (!document.hidden) { return; }
      setDrag(undefined);
      setPaused(true);
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [solved]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const layout = useMemo(() => layoutTable(size.width, size.height), [size]);
  const blanks = useMemo(() => puzzle.blanks.map(([i, j]) => squareCentre(layout, i * 2, j * 2)), [layout, puzzle]);
  const later = (run: () => void, ms: number) => { timers.current.push(window.setTimeout(run, ms)); };

  /** Moves the game on, with the sounds that go with the change. */
  const step = (from: IGame, action: GameAction): IGame => {
    const next = gameReducer(from, action);
    if (next === from) { return from; }
    setGame(next);
    const before = lineStates(puzzle, from.placement);
    const after = lineStates(puzzle, next.placement);
    const became = (state: string) => after.some((s, line) => s === state && before[line] !== state);
    if (isSolved(puzzle, next.placement)) {
      sounds.solved();
      later(() => setShowScore(true), SCORE_DELAY_MS);
    } else if (became('bad')) {
      sounds.lineFalse();
    } else if (became('ok')) {
      sounds.lineTrue();
    }
    return next;
  };
  const act = (action: GameAction) => (hinting ? game : step(game, action));

  const targetFor = (at: IPoint) => {
    const blank = nearest(blanks, at, layout.cell * REACH);
    return blank !== undefined && !game.pinned.includes(blank) ? blank : undefined;
  };
  const target = drag && targetFor(drag.at);

  const pointerSpot = (e: PointerEvent): IPoint => {
    const rect = tableRef.current!.getBoundingClientRect();
    return {x: e.clientX - rect.left, y: e.clientY - rect.top};
  };
  const homeOf = (tile: number): IPoint => {
    const blank = game.placement.indexOf(tile);
    return blank < 0 ? layout.slots[tile] : blanks[blank];
  };

  const onDown = (e: PointerEvent<HTMLElement>, tile: number) => {
    if (e.button !== 0 || drag || hinting || solved || game.pinned.includes(game.placement.indexOf(tile))) { return; }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pointer = pointerSpot(e);
    const home = homeOf(tile);
    // under a finger, hold the tile higher so it can be seen
    const raise = e.pointerType === 'mouse' ? 0 : layout.cell * 0.75;
    const grip = {x: home.x - pointer.x, y: home.y - pointer.y - raise};
    setDrag({tile, pointerId: e.pointerId, grip, at: {x: pointer.x + grip.x, y: pointer.y + grip.y}});
    sounds.lift();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) { return; }
    const pointer = pointerSpot(e);
    setDrag({...drag, at: {x: pointer.x + drag.grip.x, y: pointer.y + drag.grip.y}});
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) { return; }
    setDrag(undefined);
    const pointer = pointerSpot(e);
    const at = {x: pointer.x + drag.grip.x, y: pointer.y + drag.grip.y};
    const {tile} = drag;
    const blank = targetFor(at);
    if (blank !== undefined) {
      sounds.place();
      act({type: 'place', tile, blank});
    } else {
      sounds.rack();
      // anywhere else, the tile just goes back where it came from
      if (inside(layout.rack, at) || inside(layout.rack, pointer)) { act({type: 'return', tile}); }
    }
  };

  const onHint = () => {
    const hint = findHint(puzzle, game.placement, game.pinned);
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

  const onRecall = () => {
    const count = game.placement.filter((tile, blank) => tile !== null && !game.pinned.includes(blank)).length;
    if (act({type: 'recall'}) !== game) { sounds.tumble(count); }
  };
  const onUndo = () => {
    if (act({type: 'undo'}) !== game) { sounds.rack(); }
  };

  const hintsLeft = hintsAllowed - game.hintsUsed;
  const loose = game.placement.some((tile, blank) => tile !== null && !game.pinned.includes(blank));
  const tileSize = layout.cell * TILE;
  const box = ({x, y, width, height}: {x: number; y: number; width: number; height: number}) => ({left: x, top: y, width, height});
  const score = showScore ? scoreGame(game, elapsed + penalty) : undefined;

  return (
    <>
      <header className='top-bar'>
        <h1>{GAME_NAME}</h1>
        <div ref={clockRef} className={`clock ${rushing ? 'clock--rushing' : ''}`} role='timer' aria-label='Time'>
          {clockText(elapsed + shownPenalty)}
        </div>
        <div className='top-right'>
          <GameButton
            variant='icon' aria-label='Pause' {...tip('Pause. This hides the board.')} disabled={solved || hinting}
            onClick={() => setPaused(true)}
          >
            <svg viewBox='0 0 24 24' fill='currentColor'><path d='M6 5h4v14H6zM14 5h4v14h-4z'/></svg>
          </GameButton>
          <GameButton
            variant='icon' aria-label={mute ? 'Turn sound on' : 'Turn sound off'} {...tip(mute ? 'Sound is off' : 'Sound is on')}
            onClick={() => { setMuted(!mute); setMute(!mute); }}
          >
            <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round'>
              <path d='M4 9.5v5h3.5L12 19V5L7.5 9.5Z' fill='currentColor'/>
              <path d={mute ? 'm16 9.5 5 5m0-5-5 5' : 'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'}/>
            </svg>
          </GameButton>
        </div>
      </header>

      <main ref={tableRef} className={`table ${paused ? 'table--hidden' : ''}`}>
        {size.width > 0 && (
          <>
            <Board puzzle={puzzle} bonuses={bonuses} layout={layout} looks={looks} target={target}/>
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
            {puzzle.tiles.map((value, tile) => {
              const held = drag?.tile === tile;
              const blank = game.placement.indexOf(tile);
              const at = held ? drag.at : homeOf(tile);
              const scale = held ? 1.14 : blank < 0 ? layout.slotSize / layout.cell : 1;
              const pinned = blank >= 0 && game.pinned.includes(blank);
              return (
                <div
                  key={tile} data-tile={tile} role='img' aria-label={`Tile ${value}`}
                  className={`tile ${held ? 'tile--held' : ''} ${pinned ? 'tile--pinned' : ''} ${solved ? 'tile--solved' : ''}`}
                  style={{
                    width: tileSize, height: tileSize, fontSize: layout.cell * 0.47,
                    transform: `translate(${at.x - tileSize / 2}px, ${at.y - tileSize / 2}px) scale(${scale})`,
                  }}
                  onPointerDown={(e) => onDown(e, tile)} onPointerMove={onMove} onPointerUp={onUp}
                  onPointerCancel={() => setDrag(undefined)}
                  {...(pinned ? tip('Placed by a hint, so it stays here.') : {})}
                >
                  {value}
                </div>
              );
            })}
            {puzzle.blanks.map(([i, j], blank) => {
              const mod = puzzle.mods[i][j];
              // over the tiles, so the mark still shows on a filled square
              return mod && (
                <div
                  key={blank} className={`mark mark--${mod}`}
                  style={{
                    left: blanks[blank].x + layout.cell * (mod === 'root' ? -0.33 : 0.33), top: blanks[blank].y - layout.cell * 0.31,
                    width: layout.cell * 0.36, height: layout.cell * 0.36, fontSize: layout.cell * (mod === 'root' ? 0.26 : 0.36),
                  }}
                >
                  {MODS[mod].text}
                </div>
              );
            })}
            {bonuses.map((bonus, blank) => {
              if (bonus === 1 || game.placement[blank] === null) { return null; }
              // once a tile covers the square, a small badge keeps showing it, crossed out when it can't pay any more
              const lost = linesOf(puzzle, blank).every((line) => game.spoiled[line]);
              return (
                <div
                  key={blank} className={`mark mark--x${bonus} ${lost ? 'mark--lost' : ''}`}
                  style={{
                    left: blanks[blank].x - layout.cell * 0.31, top: blanks[blank].y + layout.cell * 0.32,
                    width: layout.cell * 0.38, height: layout.cell * 0.3, fontSize: layout.cell * 0.23,
                  }}
                >
                  ×{bonus}
                </div>
              );
            })}
            <div className='actions' style={box(layout.actions)}>
              <GameButton onClick={onUndo} disabled={hinting || solved || !game.history.length}>Undo</GameButton>
              <GameButton onClick={onRecall} disabled={hinting || solved || !loose}>Recall</GameButton>
              <GameButton
                ref={hintRef} variant='primary' onClick={onHint} disabled={hinting || solved || hintsLeft <= 0}
                {...tip(
                  `Sends back any tiles that can't stay, then places one for you. Adds ${clockText(hintSeconds)} to the clock.`,
                  `${hintsLeft} of ${hintsAllowed} hints left`,
                )}
              >
                Hint
                <span className='hint-pips' aria-label={`${hintsLeft} left`}>
                  {Array.from({length: hintsAllowed}, (_, k) => <i key={k} className={k < hintsLeft ? 'on' : ''}/>)}
                </span>
                <span className='hint-cost'>+{clockText(hintSeconds)}</span>
              </GameButton>
            </div>
          </>
        )}
      </main>

      {paused && <PausePanel time={clockText(elapsed + penalty)} onResume={() => setPaused(false)}/>}
      {score && <ScorePanel score={score} seconds={elapsed + penalty} penalty={penalty} onNewBoard={onNewBoard}/>}
    </>
  );
}
