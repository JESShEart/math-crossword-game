import {CSSProperties, useEffect, useRef} from 'react';
import {reducedMotion} from './motion';
import {sounds} from './sound';

/** The whole hop, and when in it the tile first touches down. A small bounce follows, which sounds.settle is timed to. */
const HOP_MS = 460;
const LANDS = 0.6;
/** How high it goes in % of its size, how much each press in mid-air adds, and the most it can reach. */
const HEIGHT = 50;
const HIGHER = 18;
const HIGHEST = 125;

interface IProps {
  readonly number: number;
  /** Its place in % of the board, and its lean in degrees. */
  readonly x: number;
  readonly y: number;
  readonly lean: number;
  /** Its turn to be dropped on. */
  readonly turn: number;
}

/** A loose tile on the title screen. Pressing it knocks it into the air, just for fun, and pressing again before it lands keeps it up. */
export default function TitleTile({number, x, y, lean, turn}: IProps) {
  const faceRef = useRef<HTMLSpanElement>(null);
  const hopRef = useRef<Animation>(undefined);
  const landingRef = useRef<number>(undefined);
  /** Presses since it was last on the table. */
  const pressesRef = useRef(0);

  useEffect(() => () => window.clearTimeout(landingRef.current), []);

  const hop = () => {
    if (reducedMotion()) { sounds.settle(); return; }
    const face = faceRef.current!;
    // from wherever it is now, so a press in mid-air doesn't make it jump
    const {translate, rotate, scale} = getComputedStyle(face);
    hopRef.current?.cancel();
    window.clearTimeout(landingRef.current);

    const height = Math.min(HEIGHT + HIGHER * pressesRef.current, HIGHEST);
    const side = pressesRef.current % 2 ? -1 : 1;
    const tilt = side * (7 + Math.random() * 9);
    pressesRef.current++;
    hopRef.current = face.animate([
      {translate, rotate, scale, easing: 'ease-out'},
      {offset: 0.27, translate: `0 -${height}%`, rotate: `${tilt}deg`, scale: '1.1', easing: 'ease-in'},
      {offset: LANDS, translate: '0 0%', rotate: `${-tilt / 3}deg`, scale: '1.08 0.88', easing: 'ease-out'},
      {offset: 0.74, translate: '0 -8%', rotate: `${tilt / 5}deg`, scale: '1', easing: 'ease-in'},
      {offset: 0.88, translate: '0 0%', rotate: '0deg', scale: '1.03 0.96'},
      {translate: '0 0%', rotate: '0deg', scale: '1'},
    ], HOP_MS);
    sounds.lift();
    landingRef.current = window.setTimeout(() => {
      pressesRef.current = 0;
      sounds.settle();
    }, HOP_MS * LANDS);
  };
  return (
    <span
      className='title-tile' aria-hidden onPointerDown={hop}
      style={{left: `${x}%`, top: `${y}%`, '--lean': `${lean}deg`, '--turn': turn} as CSSProperties}
    >
      <span ref={faceRef} className='tile-face'>{number}</span>
    </span>
  );
}
