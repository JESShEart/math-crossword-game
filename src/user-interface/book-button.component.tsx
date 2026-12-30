import GameButton from './game-button.component';
import {tip} from './tooltip';

/** Opens the math book. */
export default function BookButton({disabled, onClick}: {disabled?: boolean; onClick: () => void}) {
  return (
    <GameButton variant='icon' aria-label='Math book' {...tip('Math book')} disabled={disabled} onClick={onClick}>
      <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M12 6.5C9.5 4.7 6 4.3 2.5 5v13c3.5-.7 7-.3 9.5 1.5 2.5-1.8 6-2.2 9.5-1.5V5C18 4.3 14.5 4.7 12 6.5V19'/>
      </svg>
    </GameButton>
  );
}
