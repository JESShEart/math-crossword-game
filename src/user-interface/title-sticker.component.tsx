import {CSSProperties, useEffect, useState} from 'react';
import {Fruit} from '../engine/tuning';
import {anotherFruit} from './fruit';
import {reducedMotion} from './motion';
import {sounds} from './sound';
import StickerPicture from './sticker-picture.component';

/** When it's squashed flat, and when it's all over. Both match title-screen.component.css. */
const SQUASH_MS = 90;
const SQUASHED_MS = 650;

interface IProps {
  readonly first: Fruit;
  /** Its place in % of the board, its size in squares, and its lean in degrees. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly lean: number;
  /** Its turn to be slapped on. */
  readonly turn: number;
}

/** A fruit on the title screen. Pressing it squashes it, just for fun, and then another is slapped on. */
export default function TitleSticker({first, x, y, size, lean, turn}: IProps) {
  const [fruit, setFruit] = useState(first);
  const [lost, setLost] = useState(false);
  /** How many have been squashed here. */
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!lost) { return undefined; }
    const timer = window.setTimeout(() => {
      setFruit(anotherFruit(fruit));
      setLost(false);
      setCount(count + 1);
    }, SQUASHED_MS);
    return () => window.clearTimeout(timer);
  }, [lost, fruit, count]);

  const squash = () => {
    if (lost) { return; }
    setLost(true);
    window.setTimeout(sounds.squish, reducedMotion() ? 0 : SQUASH_MS);
  };
  return (
    <svg
      // a new one each time, so it's slapped on too
      key={count} className={`title-sticker ${count ? 'title-sticker--next' : ''} ${lost ? 'sticker--lost' : ''}`}
      data-fruit={fruit} viewBox='0 0 100 100' aria-hidden onPointerDown={squash}
      style={{
        left: `${x}%`, top: `${y}%`, width: `${size}em`, height: `${size}em`, '--lean': `${lean}deg`, '--turn': turn,
      } as CSSProperties}
    >
      <StickerPicture fruit={fruit} lost={lost}/>
    </svg>
  );
}
