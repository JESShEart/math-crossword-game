import {Fruit} from '../engine/tuning';
import {JUICE} from './fruit';
import FruitPicture from './fruit-picture.component';
import './sticker-picture.component.css';

/** A blot of juice with uneven lobes. */
const SPLAT = 'M50 28C62 18 70 34 84 32C98 32 92 48 98 58C100 72 82 70 74 80C64 94 54 80 42 86'
  + 'C28 92 26 76 12 74C-2 68 12 56 6 44C6 30 24 40 32 32C38 26 44 34 50 28Z';

/** A fruit, and the splat when it's lost. It goes in an svg with a 100 by 100 view box, which has the class sticker--lost then. */
export default function StickerPicture({fruit, lost}: {fruit: Fruit; lost: boolean}) {
  return (
    <>
      {lost && (
        <g className='sticker-splat' fill={JUICE[fruit]}>
          <path d={SPLAT}/>
          <circle cx='4' cy='24' r='6'/><circle cx='100' cy='22' r='5'/><circle cx='104' cy='84' r='6'/><circle cx='10' cy='92' r='4'/>
        </g>
      )}
      <g className='sticker-fruit'><FruitPicture fruit={fruit}/></g>
    </>
  );
}
