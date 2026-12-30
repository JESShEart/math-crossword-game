import {ComponentProps, Ref} from 'react';
import LcdClock from './lcd-clock.component';
import './pause-clock.component.css';
import {tip} from './tooltip';

interface IProps extends ComponentProps<typeof LcdClock> {
  readonly disabled: boolean;
  readonly onPause: () => void;
  readonly ref?: Ref<HTMLDivElement>;
}

/** The clock over the board, with a pause key in its casing. Pressing it anywhere pauses. */
export default function PauseClock({disabled, onPause, ref, ...clock}: IProps) {
  return (
    <div ref={ref} className='pause-clock'>
      <LcdClock {...clock}/>
      {/* laid over the clock rather than around it, so a screen reader can still read the time */}
      {/* eslint-disable-next-line no-restricted-syntax -- one-off: a key built into the clock, which is all pressable */}
      <button
        type='button' className='pause-clock-button' aria-label='Pause' {...tip('Pause. This hides the board.')}
        disabled={disabled} onClick={onPause}
      >
        <span className='pause-clock-key'>
          <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden><path d='M5 4h5v16H5zM14 4h5v16h-5z'/></svg>
        </span>
      </button>
    </div>
  );
}
