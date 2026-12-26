import {CSSProperties, useState} from 'react';
import {newSeed} from './engine/random';
import {clearBoard, nextBoard, runTotal, startRun} from './engine/run';
import {RUN_BOARDS, TIERS} from './engine/tuning';
import GameButton from './user-interface/game-button.component';
import Game from './user-interface/game.component';
import RunPanel from './user-interface/run-panel.component';
import {nextTableTop, TABLE_TOPS} from './user-interface/tableTops';
import TooltipLayer from './user-interface/tooltip.component';

/** ?tier=1 to 8, ?board=1 to 5 and ?seed=<number> open a given board; ?dev shows pickers for the tier and board. */
const params = new URLSearchParams(window.location.search);

/** A number counted from 1 in the address, as an index into a list of this length. */
const indexParam = (name: string, length: number) => Math.min(Math.max(Math.trunc(Number(params.get(name))) || 1, 1), length) - 1;

function firstRun() {
  const seed = params.get('seed');
  return startRun(
    indexParam('tier', TIERS.length), seed !== null && Number.isFinite(Number(seed)) ? Number(seed) : newSeed(),
    indexParam('board', RUN_BOARDS.length),
  );
}

export default function App() {
  const [run, setRun] = useState(firstRun);
  /** Whether the run is finished, and its panel is showing. */
  const [over, setOver] = useState(false);
  const [table, setTable] = useState(() => nextTableTop());
  const top = TABLE_TOPS[table];
  const {puzzle, board} = run;
  const start = (tier: number, first = 0) => {
    setRun(startRun(tier, newSeed(), first));
    setOver(false);
    setTable(nextTableTop(table));
  };

  return (
    <div className={`app table--${top.kind}`} style={{'--table': top.color, '--check': top.check} as CSSProperties}>
      {over ? <RunPanel results={run.results} onNewRun={() => start(puzzle.tier)}/> : (
        <Game
          key={`${puzzle.tier}-${puzzle.seed}-${board}`}
          puzzle={puzzle}
          board={board}
          bonuses={run.bonuses}
          earlier={runTotal(run.results)}
          onNext={(score) => setRun(nextBoard(clearBoard(run, score)))}
          onFinish={(score) => {
            setRun(clearBoard(run, score));
            setOver(true);
          }}
        />
      )}
      {params.has('dev') && (
        <div className='dev-bar'>
          <span>Tier</span>
          {TIERS.map((tier, index) => (
            <GameButton
              key={tier.name} size='small' aria-pressed={index === puzzle.tier} aria-label={tier.name} onClick={() => start(index)}
            >
              {index + 1}
            </GameButton>
          ))}
          <span>Board</span>
          {RUN_BOARDS.map((_, index) => (
            <GameButton
              key={index} size='small' aria-pressed={index === board} aria-label={`Board ${index + 1}`}
              onClick={() => start(puzzle.tier, index)}
            >
              {index + 1}
            </GameButton>
          ))}
          <GameButton size='small' onClick={() => setTable((table + 1) % TABLE_TOPS.length)}>Table: {top.name}</GameButton>
          <span>seed {puzzle.seed}</span>
        </div>
      )}
      <TooltipLayer />
    </div>
  );
}
