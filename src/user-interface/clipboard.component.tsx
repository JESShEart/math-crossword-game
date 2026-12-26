import {ReactNode, useRef} from 'react';
import './clipboard.component.css';
import {useModal} from './useModal';

interface IProps {
  readonly title: string;
  /** What a screen reader calls it. */
  readonly label: string;
  /** Closes it on Escape. Leave out if it can't be closed. */
  readonly onClose?: () => void;
  readonly onPointerDown?: () => void;
  /** Always at the foot of the sheet. */
  readonly buttons: ReactNode;
  readonly children: ReactNode;
}

/** A sheet of paper on a wooden clipboard, laid over the table. Every overlay uses it, at the same size. */
export default function Clipboard({title, label, onClose, onPointerDown, buttons, children}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose, quiet: true});
  return (
    <div ref={ref} className='clipboard-backdrop'>
      <section className='clipboard' role='dialog' aria-modal aria-label={label} onPointerDown={onPointerDown}>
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
        <div className='clipboard-paper'>
          <h2>{title}</h2>
          <div className='clipboard-body'>{children}</div>
          <div className='clipboard-buttons'>{buttons}</div>
        </div>
      </section>
    </div>
  );
}
