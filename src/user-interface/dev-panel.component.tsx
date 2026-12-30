import {ReactNode, useEffect, useState} from 'react';
import {levelStart} from '../engine/profile';
import {IRun} from '../engine/run';
import {RUN_BOARDS, TIERS} from '../engine/tuning';
import {loadDevOpen, saveDevOpen} from '../save';
import './dev-panel.component.css';
import GameButton from './game-button.component';
import {IPreview, RUN_PREVIEWS, SCORE_PREVIEWS} from './panelPreviews';
import {TABLE_TOPS} from './tableTops';
import {tip} from './tooltip';

interface IProps {
  readonly xp: number;
  /** The run being played, if one is. */
  readonly run?: IRun;
  readonly table: number;
  readonly onStart: (tier: number, board: number, seed?: number) => void;
  /** Fills all but one square of the board in play. */
  readonly onFill: () => void;
  readonly onTable: () => void;
  readonly onXp: (xp: number) => void;
  /** Shows a panel with made-up scores. */
  readonly onPreview: (preview: IPreview) => void;
  readonly onReset: () => void;
}

const WRENCH = 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9'
  + 'l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z';

function Row({label, children}: {readonly label: string; readonly children: ReactNode}) {
  return (
    <div className='dev-row' role='group' aria-label={label}>
      <span className='dev-label'>{label}</span>
      <div className='dev-buttons'>{children}</div>
    </div>
  );
}

/**
 * Shortcuts for testing, shown with ?dev. A wrench in the corner, or the ` key, opens and closes them.
 * They float over the table, so the game is laid out just as a player sees it.
 */
export default function DevPanel({xp, run, table, onStart, onFill, onTable, onXp, onPreview, onReset}: IProps) {
  const [open, setOpen] = useState(loadDevOpen);
  useEffect(() => { saveDevOpen(open); }, [open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '`' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) { setOpen((was) => !was); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const tier = run?.puzzle.tier ?? 0;
  const board = run?.board ?? 0;
  const askXp = () => {
    const text = window.prompt('XP', String(xp));
    const next = Number(text);
    if (text && Number.isFinite(next) && next >= 0) { onXp(Math.round(next)); }
  };
  const askSeed = () => {
    const text = window.prompt('Seed', run ? String(run.puzzle.seed) : '');
    if (text && Number.isFinite(Number(text))) { onStart(tier, board, Number(text)); }
  };
  return (
    <div className='dev'>
      {open && (
        <div className='dev-panel' id='dev-panel' role='region' aria-label='Developer tools'>
          <Row label='Tier'>
            {TIERS.map(({name}, k) => (
              <GameButton
                key={name} size='small' aria-pressed={!!run && k === tier} aria-label={name} {...tip(name)} onClick={() => onStart(k, 0)}
              >
                {k + 1}
              </GameButton>
            ))}
          </Row>
          <Row label='Board'>
            {RUN_BOARDS.map((_, k) => (
              <GameButton
                key={k} size='small' aria-pressed={!!run && k === board} aria-label={`Board ${k + 1}`} onClick={() => onStart(tier, k)}
              >
                {k + 1}
              </GameButton>
            ))}
          </Row>
          <Row label='Puzzle'>
            <GameButton size='small' onClick={askSeed}>Seed{run && ` ${run.puzzle.seed}`}…</GameButton>
            <GameButton size='small' disabled={!run} onClick={onFill}>Fill all but one</GameButton>
          </Row>
          <Row label='Table'>
            <GameButton size='small' {...tip('Next table top')} onClick={onTable}>{TABLE_TOPS[table].name} ›</GameButton>
          </Row>
          <Row label='XP'>
            <GameButton size='small' onClick={askXp}>{xp}…</GameButton>
            <GameButton size='small' onClick={() => onXp(levelStart(TIERS.length))}>Unlock all</GameButton>
            <GameButton size='small' onClick={() => onXp(0)}>Relock all</GameButton>
          </Row>
          {([['Score', SCORE_PREVIEWS], ['Final score', RUN_PREVIEWS]] as const).map(([label, previews]) => (
            <Row key={label} label={label}>
              {previews.map((preview) => (
                <GameButton key={preview.name} size='small' aria-label={`${label}: ${preview.name}`} onClick={() => onPreview(preview)}>
                  {preview.name}
                </GameButton>
              ))}
            </Row>
          ))}
          <Row label='Profile'>
            <GameButton size='small' onClick={() => { if (window.confirm('Erase the profile and the saved run?')) { onReset(); } }}>
              Reset…
            </GameButton>
          </Row>
        </div>
      )}
      <GameButton
        variant='icon' size='small' className='dev-toggle' aria-label='Developer tools' aria-expanded={open} aria-controls='dev-panel'
        {...tip('Press ` to show or hide', 'Developer tools')} onClick={() => setOpen(!open)}
      >
        <svg
          viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.4' strokeLinecap='round' strokeLinejoin='round' aria-hidden
        >
          {open ? <path d='M6 9l6 6 6-6'/> : <path d={WRENCH}/>}
        </svg>
      </GameButton>
    </div>
  );
}
