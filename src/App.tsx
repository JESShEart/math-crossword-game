import {CSSProperties, useMemo, useState} from 'react';
import {pickBonuses} from './engine/bonus';
import {makePuzzle} from './engine/generator';
import {newSeed} from './engine/random';
import {BONUS_SQUARES, HINTS_BY_BOARD, TIERS} from './engine/tuning';
import GameButton from './user-interface/game-button.component';
import Game from './user-interface/game.component';
import {nextTableTop, TABLE_TOPS} from './user-interface/tableTops';
import TooltipLayer from './user-interface/tooltip.component';

/** ?tier=1 to 8 and ?seed=<number> open a given board; ?dev shows the tier picker. */
const params = new URLSearchParams(window.location.search);

function firstBoard() {
  const tier = Math.min(Math.max(Math.trunc(Number(params.get('tier'))) || 1, 1), TIERS.length) - 1;
  const seed = params.get('seed');
  return makePuzzle(tier, seed !== null && Number.isFinite(Number(seed)) ? Number(seed) : newSeed());
}

export default function App() {
  const [puzzle, setPuzzle] = useState(firstBoard);
  const [table, setTable] = useState(() => nextTableTop());
  const top = TABLE_TOPS[table];
  const bonuses = useMemo(() => pickBonuses(puzzle, BONUS_SQUARES), [puzzle]);
  const open = (tier: number) => {
    setPuzzle(makePuzzle(tier, newSeed()));
    setTable(nextTableTop(table));
  };

  return (
    <div className={`app table--${top.kind}`} style={{'--table': top.color, '--check': top.check} as CSSProperties}>
      <Game
        key={`${puzzle.tier}-${puzzle.seed}`}
        puzzle={puzzle}
        hintsAllowed={HINTS_BY_BOARD[0]}
        bonuses={bonuses}
        onNewBoard={() => open(puzzle.tier)}
      />
      {params.has('dev') && (
        <div className='dev-bar'>
          <span>Tier</span>
          {TIERS.map((tier, index) => (
            <GameButton
              key={tier.name} size='small' aria-pressed={index === puzzle.tier} aria-label={tier.name} onClick={() => open(index)}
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
