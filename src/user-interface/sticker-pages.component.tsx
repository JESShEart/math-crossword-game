/** The math book's last chapter: the fruit won, and counts that are only for fun. */
import {ReactNode} from 'react';
import {Medal} from '../engine/run';
import {IStats} from '../engine/stats';
import {Fruit} from '../engine/tuning';
import {FRUIT_NAME} from './fruit';
import FruitPicture from './fruit-picture.component';
import MedalPicture from './medal.component';
import {pointsText} from './points';
import './sticker-pages.component.css';

/** How many squashed fruit fill a glass. */
const FRUIT_PER_GLASS = 3;

export function MyStickers({stats}: {stats: IStats}) {
  const fruits = Object.keys(stats.fruits) as Fruit[];
  return (
    <>
      <h3>Fruit collection</h3>
      <p>{fruits.some((fruit) => stats.fruits[fruit]) ? 'All the fruit you\'ve won.' : 'Win a fruit, and it goes here.'}</p>
      <ul className='sticker-sheet'>
        {fruits.map((fruit) => {
          const count = stats.fruits[fruit];
          return (
            <li key={fruit} className={count ? '' : 'sticker-missing'}>
              <svg viewBox='0 0 100 100' aria-hidden><FruitPicture fruit={fruit}/></svg>
              <span>{FRUIT_NAME[fruit]}</span>
              <b>{count ? `×${pointsText(count)}` : 'None yet'}</b>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Such as "3 h 5 min". */
function timeText(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${pointsText(hours)} h ${minutes % 60} min` : `${minutes} min`;
}

export function ForTheRecord({stats}: {stats: IStats}) {
  const {boards, cleanLines, hints, squashed, seconds, medals} = stats;
  const glasses = Math.floor(squashed / FRUIT_PER_GLASS);
  const rows: readonly (readonly [string, ReactNode])[] = [
    ['Boards solved', pointsText(boards)],
    ['Clean lines', pointsText(cleanLines)],
    ['Hints used', pointsText(hints)],
    ['Time on solved boards', timeText(seconds)],
    ['Fruit squashed', pointsText(squashed)],
    ['Juice made', `${pointsText(glasses)} ${glasses === 1 ? 'glass' : 'glasses'}`],
  ];
  return (
    <>
      <h3>For the record</h3>
      <p>None of this counts for anything.</p>
      <dl className='record'>
        {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
      <ul className='record-medals'>
        {(Object.keys(medals) as Medal[]).map((medal) => (
          <li key={medal} role='img' aria-label={`${medals[medal]} ${medal}`}><MedalPicture medal={medal}/>×{pointsText(medals[medal])}</li>
        ))}
      </ul>
    </>
  );
}
