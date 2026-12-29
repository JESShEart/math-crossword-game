import {CSSProperties, useState} from 'react';
import {Fruit} from '../engine/tuning';
import FruitPicture from './fruit-picture.component';
import './table-top.component.css';
import {TABLE_TOPS} from './tableTops';

/** The fruit print: what is in one 240 by 240 piece of the cloth, which repeats. */
const PRINT: readonly {fruit: Fruit; place: string}[] = [
  {fruit: 'cherries', place: 'translate(20 14) rotate(-12 25 25) scale(0.5)'},
  {fruit: 'orange', place: 'translate(142 38) rotate(14 25 25) scale(0.5)'},
  {fruit: 'watermelon', place: 'translate(44 132) rotate(18 25 25) scale(0.5)'},
  {fruit: 'grapes', place: 'translate(164 158) rotate(-10 25 25) scale(0.5)'},
];

/** The table everything sits on. A new one fades in over the last. */
export default function TableTop({table}: {table: number}) {
  /** The table tops drawn, the newest last. */
  const [layers, setLayers] = useState([table]);
  const top = layers[layers.length - 1];
  if (top !== table) { setLayers([top, table]); }
  return layers.map((which, k) => {
    const {kind, color, mark, line} = TABLE_TOPS[which];
    return (
      <div
        key={which} className={`table-top table-top--${kind} ${k ? 'table-top--new' : ''}`} aria-hidden
        style={{'--color': color, '--mark': mark, '--line': line} as CSSProperties} onAnimationEnd={() => setLayers([table])}
      >
        {kind === 'fruit' && (
          <svg className='table-top-print'>
            <pattern id='fruit-print' width='240' height='240' patternUnits='userSpaceOnUse'>
              {PRINT.map(({fruit, place}) => <g key={fruit} transform={place}><FruitPicture fruit={fruit}/></g>)}
            </pattern>
            <rect width='100%' height='100%' fill='url(#fruit-print)'/>
          </svg>
        )}
      </div>
    );
  });
}
