import './best-sticker.component.css';
import {sounds} from './sound';

const POINTS = 14;
/** A badge with shallow points all round. The thick stroke rounds them off. */
const BURST = Array.from({length: POINTS * 2}, (_, k) => {
  const angle = (k * Math.PI) / POINTS;
  const radius = k % 2 ? 36 : 41;
  return `${(50 + radius * Math.sin(angle)).toFixed(1)},${(50 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(' ');

/** A sticker for a new best score, slapped on the corner of the paper. It lands with a thump. */
export default function BestSticker() {
  return (
    <svg className='best-sticker' viewBox='0 0 100 100' role='img' aria-label='New best!' onAnimationEnd={sounds.stamp}>
      <polygon className='best-sticker-edge' points={BURST}/>
      <polygon className='best-sticker-face' points={BURST}/>
      <circle className='best-sticker-ring' cx='50' cy='50' r='34'/>
      <text x='50' y='47'>NEW</text>
      <text x='50' y='65'>BEST!</text>
    </svg>
  );
}
