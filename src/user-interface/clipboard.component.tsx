import {KeyboardEvent, ReactNode, useEffect, useRef} from 'react';
import './clipboard.component.css';
import {sounds} from './sound';
import {useModal} from './useModal';

interface IProps {
  readonly title: string;
  /** A line or two under the title. */
  readonly subtitle?: ReactNode;
  /** What a screen reader calls it. */
  readonly label: string;
  /** Closes it on Escape. Leave out if it can't be closed. */
  readonly onClose?: () => void;
  /** For a sheet that can be pressed anywhere. Pressing it leaves focus on its button. */
  readonly onPointerDown?: () => void;
  /** Drawn above the text. Decoration only: the text has to say it all. Left out where there's no room. */
  readonly picture?: ReactNode;
  /** Stuck on top of the sheet. Outside the paper, so landing on it can't make it scroll. */
  readonly sticker?: ReactNode;
  /** Always at the foot of the sheet. Focus starts on the primary one, so make that the safe choice. */
  readonly buttons: ReactNode;
  readonly children: ReactNode;
}

/** The metal clip at the top. */
function Clip() {
  return (
    <svg className='clipboard-clip' viewBox='0 0 140 52' aria-hidden>
      <defs>
        <linearGradient id='clip-metal' x2='0' y2='1'>
          <stop stopColor='#f4f5f6'/><stop offset='.45' stopColor='#b9bec3'/><stop offset='1' stopColor='#858b91'/>
        </linearGradient>
      </defs>
      <path d='M48 24C48 8 58 2 70 2S92 8 92 24Z' fill='url(#clip-metal)' stroke='#6b7177'/>
      <circle cx='70' cy='14' r='5' fill='#8a5a2c' stroke='#6b7177'/>
      <rect x='6' y='21' width='128' height='28' rx='6' fill='url(#clip-metal)' stroke='#6b7177'/>
      <path d='M12 27H128' stroke='#fff' strokeOpacity='.8' strokeWidth='2'/>
    </svg>
  );
}

/** Keeps Enter, still held from opening the panel, from pressing its button too. */
const ignoreHeldEnter = (e: KeyboardEvent) => { if (e.repeat && e.key === 'Enter') { e.preventDefault(); } };

/** A sheet of paper on a wooden clipboard, laid over the table. Every overlay uses it, at the same size. */
export default function Clipboard({
  title, subtitle, label, onClose, onPointerDown, picture, sticker, buttons, children,
}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose, initialFocus: '.clipboard-buttons .game-button--primary', quiet: true});
  useEffect(() => {
    // leaving the page pauses the game, and that should be silent
    if (!document.hidden) { sounds.paper(); }
  }, []);
  return (
    <div ref={ref} className='clipboard-backdrop' onKeyDown={ignoreHeldEnter}>
      <section
        className='clipboard' role='dialog' aria-modal aria-label={label} onPointerDown={onPointerDown}
        onMouseDown={(e) => { if (onPointerDown) { e.preventDefault(); } }}
      >
        <Clip/>
        <div className='clipboard-paper'>
          <h2>{title}</h2>
          {subtitle && <div className='clipboard-subtitle'>{subtitle}</div>}
          <div className='clipboard-body'>
            {picture && <div className='clipboard-picture' aria-hidden>{picture}</div>}
            {children}
          </div>
          <div className='clipboard-buttons'>{buttons}</div>
        </div>
        {sticker}
      </section>
    </div>
  );
}
