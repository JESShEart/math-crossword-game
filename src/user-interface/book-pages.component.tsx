/** What the math book says, one component for each page. */
import {IStats} from '../engine/stats';
import {Fruit, FRUIT_POINTS, RUN_BOARDS} from '../engine/tuning';
import {BlockCube, BoardLine, DotSquare, ReadDown, Steps, TileSquare} from './book-figures.component';
import {FRUIT_NAME} from './fruit';
import FruitPicture from './fruit-picture.component';
import GameButton from './game-button.component';
import {pointsText} from './points';
import StudPicture from './stud-picture.component';
import {ForTheRecord, MyStickers} from './sticker-pages.component';
import {StudLook} from './studs';

interface IPageProps {
  readonly stats: IStats;
  /** Left out during a run, since the tutorial would leave the board. */
  readonly onTutorial?: () => void;
}

const MARKERS: readonly (readonly [StudLook, string])[] = [
  ['open', 'Not finished yet'],
  ['clean', 'True, and never wrong: clean!'],
  ['bad', 'Not true. Try something else'],
  ['cracked', 'Not finished, and was wrong once'],
  ['mended', 'True now, but was wrong once'],
];

function TheGoal({onTutorial}: Pick<IPageProps, 'onTutorial'>) {
  return (
    <>
      <h3>The goal</h3>
      <p>Drag tiles onto the gray squares until all 4 rows and all 4 columns are true. Any answer that works wins.</p>
      <BoardLine line='3 + [5] = 10 − [2]'/>
      <p>The marker at the end of each line shows how it&apos;s going:</p>
      <ul className='book-markers'>
        {MARKERS.map(([look, text]) => (
          <li key={look}><svg viewBox='-12 -12 24 24' aria-hidden><StudPicture look={look}/></svg>{text}</li>
        ))}
      </ul>
      {onTutorial && <GameButton onClick={onTutorial}>Play the tutorial</GameButton>}
    </>
  );
}

function Scoring() {
  return (
    <>
      <h3>Scoring</h3>
      <p><b>Clean lines</b> score. Once a line has been wrong it earns nothing, even after you fix it or undo.</p>
      <p><b>Fruit</b> is yours if both its row and its column stay clean.</p>
      <ul className='book-fruit'>
        {(Object.keys(FRUIT_POINTS) as Fruit[]).map((fruit) => (
          <li key={fruit}>
            <svg viewBox='0 0 100 100' role='img' aria-label={FRUIT_NAME[fruit]}><FruitPicture fruit={fruit}/></svg>
            {FRUIT_POINTS[fruit]}
          </li>
        ))}
      </ul>
      <p><b>Time</b> earns a bonus: the faster, the bigger.</p>
      <p><b>Hints</b> place a tile for you, but add time to the clock.</p>
      <p><b>A run</b> is up to {RUN_BOARDS.length} boards, each worth more than the last. Finish them all for a medal.</p>
    </>
  );
}

function RowsAndColumns() {
  return (
    <>
      <h3>Across and down</h3>
      <p>Rows read left to right. Columns read top to bottom, in just the same way.</p>
      <ReadDown line='9 − 4 + 2 = 7'/>
      <p>Always start at the top: this is 9 − 4, not 4 − 9.</p>
    </>
  );
}

function EqualsAnywhere() {
  return (
    <>
      <h3>Where the = goes</h3>
      <p>It isn&apos;t always near the end. Work out each side by itself: they must come to the same number.</p>
      <BoardLine line='2 × 6 = 15 − 3'/>
      <p className='book-sides'><span>12</span><span>12</span></p>
      <BoardLine line='14 = 8 + 4 + 2'/>
      <p className='book-sides book-sides--early'><span>14</span><span>14</span></p>
      <p>Every number is in two lines, one across and one down, so a tile has to suit both.</p>
    </>
  );
}

function OrderOfOperations() {
  return (
    <>
      <h3>What comes first</h3>
      <ol className='book-order'>
        <li><b>( )</b> whatever is inside</li>
        <li><b>3² √9</b> powers and roots</li>
        <li><b>× ÷</b> from left to right</li>
        <li><b>+ −</b> from left to right</li>
      </ol>
      <p>So here, the × goes before the +:</p>
      <Steps steps={['2 + *3 × 4*', '*2 + 12*', '14']} wrong='5 × 4 = 20'/>
      <p>Parentheses change that. Now the + goes first:</p>
      <BoardLine line='20 = (2 + 3) × 4'/>
      <p>They&apos;re only for the row. Going down a column, pay them no attention.</p>
    </>
  );
}

function OrderGoingDown() {
  return (
    <>
      <h3>In a column</h3>
      <p>The same order works going down. The ÷ is lower, but it still goes first.</p>
      <div className='book-beside'>
        <BoardLine line='20 − 12 ÷ 4 = 17' down/>
        <Steps steps={['20 − *12 ÷ 4*', '*20 − 3*', '17']} wrong='8 ÷ 4 = 2'/>
      </div>
      <p>× and ÷ are equals, so take them in the order you meet them. So are + and −: 10 − 4 + 3 is 9, not 3.</p>
    </>
  );
}

function Powers() {
  return (
    <>
      <h3>Powers</h3>
      <p>A small number says how many times to use the big one.</p>
      <div className='book-power'><DotSquare/><p><b>3² = 3 × 3 = 9</b><br/>3 squared: 3 rows of 3</p></div>
      <div className='book-power'><BlockCube/><p><b>2³ = 2 × 2 × 2 = 8</b><br/>2 cubed: 2 blocks each way</p></div>
      <p>On the board, the power belongs to the square. It works on whatever tile you put there.</p>
      <p className='book-sum'><TileSquare mod='sq'>3</TileSquare> = 9 <TileSquare mod='sq'>5</TileSquare> = 25</p>
    </>
  );
}

function Roots() {
  return (
    <>
      <h3>Square roots</h3>
      <p>A root undoes a square. √49 asks: what times itself makes 49? 7 × 7 does, so it&apos;s 7.</p>
      <p className='book-sum'><TileSquare mod='root'>49</TileSquare> = 7</p>
      <table className='book-table'>
        <thead><tr><th>Number</th><th>Squared</th><th>Cubed</th></tr></thead>
        <tbody>
          {Array.from({length: 10}, (_, k) => k + 1).map((n) => (
            <tr key={n}><th>{n}</th><td>{n ** 2}</td><td>{pointsText(n ** 3)}</td></tr>
          ))}
        </tbody>
      </table>
      <p>For a root, find the number under Squared and look to its left.</p>
    </>
  );
}

function MysteryTile() {
  return (
    <>
      <h3>What is it?</h3>
      <p>The last board of a run has one tile with its number hidden.</p>
      <BoardLine line='5 + [?] = [12] − 3'/>
      <p>
        Once every other number in its row or column is in, it turns into the one that&apos;s missing.
        Here 12 − 3 is 9, so it becomes a 4.
      </p>
    </>
  );
}

function UsingIt() {
  return (
    <>
      <h3>Using it well</h3>
      <p>It can only be a whole number, from 1 up to the largest a tile can have. If its line needs anything else, that line is wrong.</p>
      <p>One number has to suit both its row and its column.</p>
      <p>You can move it like any tile, and it works out its number again.</p>
      <p><b>Tip:</b> if it turns into a number you still have on your rack, it may be in the wrong place.</p>
    </>
  );
}

/** Two for each chapter, in the order of BOOK_CHAPTERS. */
const PAGES = [
  TheGoal, Scoring, RowsAndColumns, EqualsAnywhere, OrderOfOperations, OrderGoingDown, Powers, Roots, MysteryTile, UsingIt,
  MyStickers, ForTheRecord,
];

export default function BookPage({page, ...props}: IPageProps & {page: number}) {
  const Page = PAGES[page];
  return <Page {...props}/>;
}
