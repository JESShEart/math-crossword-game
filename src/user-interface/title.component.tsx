import {GAME_NAME} from '../name';
import './title.component.css';

/** The signs that stand in for each O, in turn. */
const SIGNS = ['M50 27V73M27 50H73', 'M27 50H73', 'M34 34 66 66M66 34 34 66'];

/** The game's name, with every O drawn as a math sign in a ring. */
export default function Title() {
  let count = 0;
  const letters = [...GAME_NAME.toUpperCase()].map((letter, k) => {
    if (letter !== 'O') { return <span key={k}>{letter}</span>; }
    const which = count++ % SIGNS.length;
    return (
      <svg key={k} className={`title-o title-o--${which}`} viewBox='0 0 100 100'>
        <circle cx='50' cy='50' r='43'/><path d={SIGNS[which]}/>
      </svg>
    );
  });
  return <h1 className='title' aria-label={GAME_NAME}><span aria-hidden>{letters}</span></h1>;
}
