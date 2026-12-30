import CleanMark from './clean-mark.component';
import './stud-picture.component.css';
import {StudLook} from './studs';

/** Radius of the round studs. The clean one is a star instead. */
const STUD_RADIUS = {open: 5, cracked: 7, mended: 9.5, bad: 9.5};

/** The marker at the end of a line. Its shape changes along with its colour. For a viewBox of -12 -12 24 24. */
export default function StudPicture({look}: {look: StudLook}) {
  return (
    <g className={`stud-face stud-face--${look}`}>
      {look === 'clean' ? <CleanMark/> : <circle className='stud-body' r={STUD_RADIUS[look]}/>}
      {look === 'mended' && <path className='stud-mark' d='M-3.6 .2-1 2.8 3.8-2.6'/>}
      {look === 'cracked' && <path className='stud-mark' d='M1.6-6.6-1.6-2 1.8 1.4-1.2 6.7'/>}
      {look === 'bad' && <path className='stud-mark' d='M-4.6-2.2H4.6M-4.6 2.2H4.6M2.6-5.6-2.6 5.6'/>}
    </g>
  );
}
