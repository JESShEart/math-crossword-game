import {expect, Locator, Page, test} from '@playwright/test';
import {emptyPlacement, linesOf} from '../src/engine/board';
import {makePuzzle} from '../src/engine/generator';
import {findSolutions} from '../src/engine/hint';
import {IRun, nextBoard, startRun} from '../src/engine/run';
import {pointsText} from '../src/user-interface/points';

const SEED = 7;
const board = (tier: number) => {
  const puzzle = makePuzzle(tier - 1, SEED);
  return {puzzle, solution: findSolutions(puzzle, emptyPlacement(puzzle))[0]};
};
async function open(page: Page, tier = 1, runBoard = 1) {
  await page.goto(`/?tier=${tier}&seed=${SEED}&board=${runBoard}`);
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await page.waitForTimeout(320);
}
const tileAt = (page: Page, tile: number) => page.locator(`[data-tile="${tile}"]`);

async function middle(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!;
  return {x: box.x + box.width / 2, y: box.y + box.height / 2};
}

/** Waits for the tile to stop sliding, then drags it with real mouse events. */
async function drag(page: Page, tile: number, to: {x: number; y: number}) {
  await page.waitForTimeout(320);
  await dragNow(page, tile, to);
}

/** For a tile that is already still. */
async function dragNow(page: Page, tile: number, to: {x: number; y: number}) {
  const from = await middle(page, `[data-tile="${tile}"]`);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2);
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
}
const dragToBlank = async (page: Page, tile: number, blank: number) => drag(page, tile, await middle(page, `[data-blank="${blank}"]`));

async function expectOnBlank(page: Page, tile: number, blank: number) {
  const to = await middle(page, `[data-blank="${blank}"]`);
  await expect.poll(async () => {
    const at = await middle(page, `[data-tile="${tile}"]`);
    return Math.hypot(at.x - to.x, at.y - to.y);
  }).toBeLessThan(3);
}

/** Drags a whole board's solution into place. The tiles left on the rack stay still, so only the first needs a wait. */
async function solve(page: Page, run: IRun) {
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await page.waitForTimeout(320);
  const solution = findSolutions(run.puzzle, emptyPlacement(run.puzzle))[0];
  for (const [blank, tile] of solution.entries()) { await dragNow(page, tile!, await middle(page, `[data-blank="${blank}"]`)); }
  await page.locator('.clipboard').click({position: {x: 100, y: 10}}); // skips the counting up
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true');
}
const totalOnPanel = async (page: Page) => Number((await page.locator('.score-total dd').textContent())!.replaceAll(',', ''));

/** The pause panel gives the run's score, once there is one, and still fits. */
async function checkPausedScore(page: Page, board: number, sum: number) {
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await page.getByRole('button', {name: 'Pause', exact: true}).click();
  const panel = page.getByRole('dialog', {name: 'Paused'});
  await expect(panel).toBeVisible();
  const line = panel.locator('.clipboard-subtitle');
  if (sum === 0) {
    await expect(line).toHaveText('Board 1 of 5');
  } else {
    await expect(line).toHaveText(`Board ${board + 1} of 5 · Run so far: ${pointsText(sum)}`);
    const before = page.viewportSize()!;
    for (const [screen, width, height] of [['desktop', 1280, 720], ['phone', 390, 844], ['sideways', 844, 390]] as const) {
      await page.setViewportSize({width, height});
      await page.waitForTimeout(700);
      await page.screenshot({path: `test-results/paused-score-${screen}.png`});
      const tall = await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight);
      if (screen === 'sideways') { expect(tall).toBeLessThanOrEqual(height); } else { expect(tall).toBe(448); }
    }
    await page.setViewportSize(before);
  }
  await panel.getByRole('button', {name: 'Resume'}).click();
  await expect(panel).toHaveCount(0);
}

// the slowest test, so it's first: the others run beside it
test('a run of 5 boards: hints run out, a new table top for each, and a medal', async ({page}) => {
  test.setTimeout(90_000);
  await open(page);
  const tables = [await page.locator('.app').getAttribute('data-table')];
  let run = startRun(0, SEED);
  let sum = 0;
  for (const [k, hints] of [3, 2, 1, 0, 0].entries()) {
    await expect(page.locator('.run-mark')).toHaveAttribute('aria-label', new RegExp(`^Board ${k + 1} of 5`));
    await expect(page.locator('.hint-pips i')).toHaveCount(hints);
    await expect(page.locator('.sticker')).toHaveCount([1, 2, 2, 3, 4][k]);
    if (k === 0 || k === 2) { await checkPausedScore(page, k, sum); }
    await solve(page, run);
    sum += await totalOnPanel(page);
    if (k > 0 && k < 4) { await expect(page.locator('.score-so-far')).toHaveText(`Run so far: ${pointsText(sum)}`); }
    if (k === 1) { // asked from a scorecard, the question counts the board just cleared
      await page.getByRole('button', {name: 'Finish'}).click();
      await expect(page.getByRole('dialog', {name: 'End this run?'}).locator('.clipboard-subtitle'))
        .toHaveText(`Board 2 of 5 · Run so far: ${pointsText(sum)}`);
      await page.keyboard.press('Escape');
      await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true');
    }
    await page.waitForTimeout(800); // the stamp has landed
    await page.screenshot({path: `test-results/run-board-${k + 1}.png`});
    expect(await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight)).toBe(448);
    if (k < 4) {
      await page.getByRole('button', {name: 'Next board'}).click();
      run = nextBoard(run);
      await expect(page.locator('.run-mark')).toHaveAttribute('aria-label', new RegExp(`^Board ${k + 2} of 5`));
      tables.push(await page.locator('.app').getAttribute('data-table'));
    }
  }
  await expect(page.getByRole('button', {name: 'Finish'})).toHaveCount(0);
  await page.getByRole('button', {name: 'See your run'}).click();
  const panel = page.getByRole('dialog', {name: 'Run finished'});
  await expect(panel.getByRole('img', {name: 'Gold medal'})).toBeVisible();
  await expect(page.locator('.run-total dd')).toHaveText(pointsText(sum));
  expect(await page.locator('.app').getAttribute('data-table')).toBe(tables[4]);
  expect(new Set(tables).size).toBe(5);
  for (const [screen, width, height] of [['desktop', 1280, 720], ['phone', 390, 844], ['sideways', 844, 390]] as const) {
    await page.setViewportSize({width, height});
    await page.waitForTimeout(700);
    await page.screenshot({path: `test-results/run-panel-${screen}.png`});
    const tall = await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight);
    if (screen === 'sideways') { expect(tall).toBeLessThanOrEqual(height); } else { expect(tall).toBe(448); }
    // it all shows without scrolling
    expect(await page.locator('.clipboard-paper').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  }
  // a board opened from the address earns nothing, and can't be a best
  await expect(page.locator('.best-sticker')).toHaveCount(0);
  await page.getByRole('button', {name: 'Home', exact: true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', {name: 'Level 1'})).toBeVisible();
  await expect(page.locator('.tier-best')).toHaveCount(0);
  await page.getByRole('button', {name: 'Play Numbers to 10', exact: true}).click();
  await expect(page.locator('.run-mark')).toHaveAttribute('aria-label', /^Board 1 of 5/);
  expect(await page.locator('.app').getAttribute('data-table')).not.toBe(tables[4]);
});

test('solve a board by dragging, and see a clean score', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, 2, 3); // the third board of a run has an orange and grapes
  const {solution} = board(2);
  for (const [blank, tile] of solution.entries()) {
    await dragToBlank(page, tile!, blank);
    await expectOnBlank(page, tile!, blank);
  }
  await expect(page.locator('[data-look="clean"]')).toHaveCount(8);
  await page.waitForTimeout(400);
  await page.screenshot({path: 'test-results/solved.png'});
  await page.waitForTimeout(150);
  await page.screenshot({path: 'test-results/wave.png'});
  await expect(page.getByRole('dialog')).toContainText('8 clean equations × 200');
  await expect(page.locator('.clipboard-subtitle')).toHaveText('Board 3 of 5 Numbers to 10, powers and roots');
  await page.screenshot({path: 'test-results/tallying.png'});
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true');
  await page.waitForTimeout(400);
  expect(await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight)).toBe(448); // like every other panel
  await page.screenshot({path: 'test-results/scorecard.png'});
  await expect(page.getByRole('dialog')).toContainText('500'); // both fruits
  await page.screenshot({path: 'test-results/score.png'});
  for (const [screen, width, height] of [['tiny-phone', 320, 568], ['small-phone', 360, 640], ['sideways', 667, 331]] as const) {
    await page.setViewportSize({width, height});
    await page.waitForTimeout(500);
    await page.screenshot({path: `test-results/score-${screen}.png`});
  }
  await page.setViewportSize({width: 1280, height: 720});
  await page.getByRole('button', {name: 'Next board'}).click();
  await expect(page.locator('[data-look="open"]')).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('the scorecard counts only clean equations and the fruit that was won', async ({page}) => {
  await page.setViewportSize({width: 320, height: 568});
  await open(page, 1, 4); // cherries, an orange and grapes
  const {puzzle, fruits} = startRun(0, SEED, 3);
  const solution = findSolutions(puzzle, emptyPlacement(puzzle))[0];
  // the tile for the grapes trades places with another of a different number, then they swap back
  const a = fruits.indexOf('grapes');
  const b = solution.findIndex((tile) => puzzle.tiles[tile!] !== puzzle.tiles[solution[a]!]);
  const wrong = solution.map((tile, blank) => (blank === a ? solution[b] : blank === b ? solution[a] : tile));
  for (const [blank, tile] of wrong.entries()) { await dragToBlank(page, tile!, blank); }
  await dragToBlank(page, solution[a]!, a);
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true', {timeout: 8000});
  const spoiled = [...new Set([...linesOf(puzzle, a), ...linesOf(puzzle, b)])];
  const won = fruits.filter((fruit, blank) => fruit && !linesOf(puzzle, blank).some((line) => spoiled.includes(line)));
  const clean = page.locator('.score-line').first();
  await expect(clean.locator('dt')).toHaveText(`${8 - spoiled.length} clean equations × 250`);
  await expect(clean.locator('dd')).toHaveText(pointsText((8 - spoiled.length) * 250));
  expect(won.length).toBeGreaterThan(0);
  await expect(page.locator('.score-fruit')).toHaveCount(won.length);
  await expect(page.locator('.score-lines').getByRole('img', {name: 'Grapes'})).toHaveCount(0);
  await page.screenshot({path: 'test-results/score-messy.png'});
});

test('swap, missed drop, back to the rack and undo', async ({page}) => {
  await open(page);
  const home = await middle(page, '[data-tile="0"]');
  await dragToBlank(page, 0, 0);
  await dragToBlank(page, 1, 1);
  await dragToBlank(page, 0, 1);
  await expectOnBlank(page, 0, 1);
  await expectOnBlank(page, 1, 0);
  await drag(page, 0, {x: 5, y: 300}); // off the board: goes back to its square
  await expectOnBlank(page, 0, 1);
  await drag(page, 0, home);
  await expect.poll(async () => Math.abs((await middle(page, '[data-tile="0"]')).y - home.y)).toBeLessThan(2);
  await page.getByRole('button', {name: 'Undo'}).click();
  await expectOnBlank(page, 0, 1);
});

test('a tile can be carried by keyboard', async ({page}) => {
  await open(page);
  const press = (key: string) => page.keyboard.press(key);
  const cursor = page.locator('.key-cursor');
  const held = page.locator('.tile--held');
  await expect(cursor).toHaveCount(0);
  await press('ArrowRight'); // only shows it, on the first tile
  await expect(cursor).toHaveAttribute('data-on', 'rack');
  await press('ArrowRight');
  await press('ArrowUp'); // nothing on the board to go to yet
  await expect(cursor).toHaveAttribute('data-on', 'rack');
  await page.waitForTimeout(200);
  await page.screenshot({path: 'test-results/keyboard-cursor.png'});
  await press('Space');
  await expect(held).toHaveAttribute('data-tile', '1');
  await expect(page.locator('.well--open')).toHaveCount(8);
  await expect(page.locator('.well--target [data-blank="4"]')).toHaveCount(1); // the nearest in the bottom row
  await page.waitForTimeout(300);
  await page.screenshot({path: 'test-results/keyboard-carry.png'});
  await press('z'); // not while carrying
  await press('h');
  await expect(held).toHaveCount(1);
  await press('Escape'); // puts it back, without pausing
  await expect(held).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.tile--placed')).toHaveCount(0);
  await press('Enter');
  await press('Enter');
  await expectOnBlank(page, 1, 4);
  // back on the rack for the next tile, which goes to an empty square
  await expect(cursor).toHaveAttribute('data-on', 'rack');
  await press('Space');
  await press('Space');
  await expectOnBlank(page, 2, 5);
  await expectOnBlank(page, 1, 4);
  // with nothing in hand, it goes only to tiles, and off one that an undo takes away
  await press('ArrowUp');
  await expect(cursor).toHaveAttribute('data-on', 'board');
  await expect(cursor).toHaveAttribute('data-index', '5');
  await press('ArrowRight');
  await expect(cursor).toHaveAttribute('data-index', '5');
  await press('z');
  await expect(page.locator('.tile--placed')).toHaveCount(1);
  await expect(cursor).toHaveAttribute('data-on', 'rack'); // the nearest tile left
  await press('z');
  await expect(page.locator('.tile--placed')).toHaveCount(0);
  // Escape pauses, and Escape again goes on
  await press('Escape');
  await expect(page.getByRole('dialog', {name: 'Paused'})).toBeVisible();
  await press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await press('h');
  await expect(page.getByRole('dialog', {name: 'Use a hint?'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Use a hint'})).toBeFocused();
  await press('Shift+Tab');
  await press('Enter'); // on Keep playing, and nothing is picked up behind it
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(held).toHaveCount(0);
  // the mouse takes over
  await dragToBlank(page, 0, 3);
  await expectOnBlank(page, 0, 3);
  await expect(cursor).toHaveCount(0);
});

test('closing a panel puts focus back on the button that opened it', async ({page}) => {
  await open(page);
  const pause = page.getByRole('button', {name: 'Pause', exact: true});
  const hint = page.getByRole('button', {name: /^Hint/});
  for (const [opener, cancel] of [[pause, 'Resume'], [hint, 'Keep playing']] as const) {
    await opener.click();
    await expect(page.locator('.clipboard :focus')).toHaveCount(1);
    await expect(page.locator(':focus-visible')).toHaveCount(0); // no ring for the mouse
    await page.keyboard.press('Shift');
    await expect(page.locator('.clipboard :focus-visible')).toHaveCount(1); // until a key is pressed
    await page.getByRole('button', {name: cancel}).click();
    await expect(opener).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('.clipboard :focus-visible')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  }
  // by way of a second question
  await pause.click();
  await page.getByRole('button', {name: 'End run'}).click();
  await page.getByRole('button', {name: 'Keep playing'}).click();
  await expect(pause).toBeFocused();
});

test('Tab goes from the tiles to the nearest button, whichever had focus before', async ({page}) => {
  await open(page);
  const hint = page.getByRole('button', {name: /^Hint/});
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await expect(page.getByRole('button', {name: 'Undo'})).toBeDisabled();
  await hint.focus();
  for (const key of ['ArrowLeft', 'Tab']) { await page.keyboard.press(key); }
  await expect(hint).toBeFocused();
  // with a tile down, Undo comes first
  for (const key of ['ArrowLeft', 'Space', 'Space', 'Tab']) { await page.keyboard.press(key); }
  await expect(page.getByRole('button', {name: 'Undo'})).toBeFocused();
});

test('the mouse can take over a tile carried by keyboard', async ({page}) => {
  await open(page);
  const tile = '[data-tile="0"]';
  const carry = async (...keys: string[]) => {
    for (const key of keys) { await page.keyboard.press(key); }
    await page.waitForTimeout(320);
    const at = await middle(page, tile);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.waitForTimeout(320);
    const now = await middle(page, tile);
    expect(Math.hypot(now.x - at.x, now.y - at.y)).toBeLessThan(2); // it stays where it was held
  };
  // let go at once, it lands on the square it was held over
  await carry('ArrowRight', 'Space', 'ArrowRight');
  await page.mouse.up();
  await expectOnBlank(page, 0, 5);
  // or it's dragged on from there
  await page.keyboard.press('Escape'); // pauses, since nothing is held
  await page.keyboard.press('Escape');
  await carry('ArrowRight', 'ArrowUp', 'Space', 'ArrowRight');
  const to = await middle(page, '[data-blank="0"]');
  await page.mouse.move(to.x, to.y, {steps: 4});
  await page.mouse.up();
  await expectOnBlank(page, 0, 0);
});

test('while dragging, every square a tile can go on is marked', async ({page}) => {
  await open(page);
  await dragToBlank(page, 1, 1);
  await page.waitForTimeout(320);
  const from = await middle(page, '[data-tile="0"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y - 150, {steps: 4});
  await expect(page.locator('.well--open, .well--target')).toHaveCount(8);
  await page.waitForTimeout(500);
  await page.screenshot({path: 'test-results/dragging.png'});
  await page.mouse.up();
  await expect(page.locator('.well--open')).toHaveCount(0);
});

test('the squares keep breathing in step after a tile is dragged over them', async ({page}) => {
  await open(page);
  const spots = [];
  for (const blank of [0, 1, 2]) { spots.push(await middle(page, `[data-blank="${blank}"]`)); }
  const from = await middle(page, '[data-tile="0"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 5);
  for (const [blank, spot] of spots.entries()) {
    await page.mouse.move(spot.x, spot.y);
    await expect(page.locator(`.well--target [data-blank="${blank}"]`)).toHaveCount(1);
    await page.waitForTimeout(130);
  }
  await page.mouse.move(from.x, from.y);
  await expect(page.locator('.well--target')).toHaveCount(0);
  const starts = await page.evaluate(() => document.getAnimations()
    .filter((animation) => (animation as CSSAnimation).animationName === 'well-breathe')
    .map((animation) => animation.startTime));
  expect(starts).toHaveLength(8);
  expect(new Set(starts).size).toBe(1);
  await page.mouse.up();
});

test("a line's marker and tooltip say if the math works out, and if it is clean", async ({page}) => {
  const {solution} = board(1);
  await open(page);
  const row = page.locator('[data-line="0"]');
  const tooltip = page.getByRole('tooltip');
  /** Checks the marker's look and what its tooltip says. */
  const expectTip = async (line: Locator, look: string, says: string) => {
    await expect(line).toHaveAttribute('data-look', look);
    await line.hover();
    await expect(tooltip).toHaveText(says);
    await page.waitForTimeout(350);
    await page.screenshot({path: `test-results/marker-${look}.png`});
  };
  await expectTip(row, 'open', 'Clean so far');
  await dragToBlank(page, 0, 0); // the row's only blank, and the wrong tile
  await expectTip(row, 'bad', 'Oops, check your math!');
  await page.getByRole('button', {name: 'Undo'}).click();
  await expectTip(row, 'cracked', 'Was wrong once');
  for (const [blank, tile] of solution.entries()) {
    await dragToBlank(page, tile!, blank);
    if (blank === 0) { await expectTip(row, 'mended', 'The math works out!'); }
    if (await page.locator('[data-look="clean"]').count() > 0) { break; }
  }
  await expectTip(page.locator('[data-look="clean"]').first(), 'clean', 'The math works out! (Clean)');
});

test('every panel is the same size, and fits a short window', async ({page}) => {
  await open(page);
  await dragToBlank(page, 0, 1);
  await dragToBlank(page, 1, 2);
  await page.waitForTimeout(350);
  const sheet = page.locator('.clipboard');
  for (const [screen, width, height] of [['desktop', 1280, 720], ['phone', 390, 844], ['sideways', 844, 390]] as const) {
    await page.setViewportSize({width, height});
    for (const name of ['Pause', 'Hint']) {
      await page.getByRole('button', {name: new RegExp(`^${name}`)}).click();
      // its size before the entrance animation moves or turns it
      const size = await sheet.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
      if (screen === 'sideways') { expect(size[1]).toBeLessThanOrEqual(height); } else {
        expect(size).toEqual([Math.min(370, width - 24), 448]);
      }
      await expect(page.locator('.top-bar .lcd--blinking')).toHaveCount(1);
      await page.waitForTimeout(450);
      if (name === 'Hint' && screen !== 'sideways') {
        const [clock, paper] = [await middle(page, '.clipboard .lcd'), await middle(page, '.clipboard-paper')];
        expect(Math.abs(clock.x - paper.x)).toBeLessThan(1);
      }
      if (name === 'Pause') { await page.waitForTimeout(200); } // into the dark half of a blink
      await page.screenshot({path: `test-results/panel-${screen}-${name}.png`});
      await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
      await expect(page.locator('.lcd--blinking')).toHaveCount(0);
    }
  }
});

test('a fruit comes back while its tile is dragged off', async ({page}) => {
  await open(page, 1, 3);
  const size = async () => (await page.locator('[data-fruit="orange"]').boundingBox())!.width;
  const full = await size();
  // the right tile for the orange, so it isn't squashed
  const tile = board(1).solution[0]!;
  await dragToBlank(page, tile, 0);
  await expect.poll(size).toBeLessThan(full * 0.8);
  await expect(page.locator('.sticker--lost')).toHaveCount(0);
  const from = await middle(page, `[data-tile="${tile}"]`);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 150, from.y + 90, {steps: 6});
  await expect.poll(async () => Math.abs(await size() - full)).toBeLessThan(1);
  await page.waitForTimeout(250);
  await page.screenshot({path: 'test-results/dragging-off-fruit.png'});
  await page.mouse.up();
});

test('the mystery tile turns into the number its line needs', async ({page}) => {
  await open(page, 8, 5);
  const {puzzle} = startRun(7, SEED, 4);
  const solution = findSolutions(puzzle, emptyPlacement(puzzle))[0] as number[];
  const mystery = puzzle.tiles.length - 1;
  const tile = tileAt(page, mystery);
  await expect(tile).toHaveText('?');
  await tile.hover();
  await expect(page.getByRole('tooltip')).toContainText('Mystery tile');
  await page.waitForTimeout(300);
  await page.screenshot({path: 'test-results/mystery-rack.png'});
  // all of its row, then the tile itself
  const spot = solution.indexOf(mystery);
  const [row] = linesOf(puzzle, spot);
  const others = solution.flatMap((_, blank) => (blank !== spot && linesOf(puzzle, blank)[0] === row ? [blank] : []));
  for (const blank of [...others, spot]) { await dragToBlank(page, solution[blank], blank); }
  await expect(tile.locator('.mystery-number')).toHaveText(/^[0-9]+$/);
  await expect(tile.locator('.mystery-mark')).toBeVisible();
  await expect(page.locator(`[data-line="${row}"]`)).toHaveAttribute('data-look', 'clean');
  await page.mouse.move(1, 1);
  await page.waitForTimeout(700);
  await page.screenshot({path: 'test-results/mystery-placed.png'});
  // back on the rack, it's a mystery again
  await page.getByRole('button', {name: 'Undo'}).click();
  await expect(tile).toHaveText('?');
});

test('tiles can be rearranged on the rack', async ({page}) => {
  await open(page);
  const x = async (tile: number) => (await middle(page, `[data-tile="${tile}"]`)).x;
  const spots = [await x(0), await x(1), await x(2), await x(3)];
  await drag(page, 0, await middle(page, '[data-tile="3"]'));
  for (const [tile, spot] of [[1, 0], [2, 1], [3, 2], [0, 3]]) {
    await expect.poll(async () => Math.abs(await x(tile) - spots[spot])).toBeLessThan(2);
  }
  // a tile from the board can go to any place on the rack too
  await dragToBlank(page, 5, 0);
  await drag(page, 5, {x: spots[0], y: (await middle(page, '[data-tile="1"]')).y});
  for (const [tile, spot] of [[5, 0], [1, 1], [2, 2], [3, 3]]) {
    await expect.poll(async () => Math.abs(await x(tile) - spots[spot])).toBeLessThan(2);
  }
});

test('tiles and stickers stay on the board while the window changes size', async ({page}) => {
  await open(page);
  await dragToBlank(page, 0, 1);
  await page.waitForTimeout(350);
  for (const width of [1000, 700, 1200]) {
    await page.setViewportSize({width, height: 700});
    // two frames: enough to lay out, far too few for a slide to finish
    const off = await page.evaluate(() => new Promise<number[]>((done) => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const mid = (el: Element) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
        const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        const slots = [...document.querySelectorAll('[data-blank]')].map(mid);
        const things = [document.querySelector('[data-tile="0"]')!, ...document.querySelectorAll('.sticker')];
        done(things.map((el) => Math.min(...slots.map((slot) => gap(mid(el), slot)))));
      }));
    }));
    expect(off.length).toBeGreaterThan(1);
    // a sticker under a tile sits in the corner, about half a square away
    for (const distance of off) { expect(distance).toBeLessThan(35); }
    expect(off[0]).toBeLessThan(3);
  }
});

test('a line that does not add up is marked, and stays spoiled once mended', async ({page}) => {
  await open(page, 1, 3);
  const {puzzle, solution} = board(1);
  // fill the board with two tiles traded, then trade them back
  const wrong = [...solution] as number[];
  [wrong[0], wrong[1]] = [wrong[1], wrong[0]];
  for (const [blank, tile] of wrong.entries()) { await dragToBlank(page, tile, blank); }
  const bad = page.locator('[data-look="bad"]');
  await expect(bad.first()).toBeVisible();
  await page.screenshot({path: 'test-results/invalid.png'});
  await page.waitForTimeout(250);
  await page.screenshot({path: 'test-results/squashing.png'});
  // a fruit is squashed when either of its lines is wrong
  await expect(page.locator('.sticker--lost')).not.toHaveCount(0);
  const badLines = await bad.evaluateAll((all) => all.map((el) => Number((el as HTMLElement).dataset.line)));
  const touched = [...linesOf(puzzle, 0), ...linesOf(puzzle, 1)];
  expect(badLines.every((line) => touched.includes(line))).toBe(true);
  await dragToBlank(page, wrong[0], 1);
  await expect(page.locator('[data-look="mended"]')).toHaveCount(badLines.length);
  await expect(page.locator('[data-look="clean"]')).toHaveCount(8 - badLines.length);
});

test('a hint sends back clashing tiles, places one, and adds time', async ({page}) => {
  await open(page);
  const {solution} = board(1);
  const [a, b, c] = solution as number[];
  await dragToBlank(page, a, 0);
  await dragToBlank(page, b, 1);
  await dragToBlank(page, c, 7); // clashes
  await page.getByRole('button', {name: /^Hint/}).hover();
  await expect(page.getByRole('tooltip')).toContainText('Adds 0:30');
  await page.getByRole('button', {name: /^Hint/}).click();
  await expect(page.getByRole('dialog')).toContainText('+0:30');
  await expect(page.locator('.tile--pinned')).toHaveCount(0);
  await page.waitForTimeout(450);
  await page.screenshot({path: 'test-results/hint-dialog.png'});
  await page.getByRole('button', {name: 'Use a hint'}).click();
  await page.waitForTimeout(400);
  await page.screenshot({path: 'test-results/hint-flying.png'});
  await expect(page.locator('.lcd--rushing')).toBeVisible();
  await page.waitForTimeout(350);
  await page.screenshot({path: 'test-results/hint-landing.png'});
  await expect(page.locator('.tile--pinned')).toHaveCount(1);
  await expectOnBlank(page, a, 0);
  await expectOnBlank(page, b, 1);
  await expect(page.getByRole('timer')).toHaveText(/0:3\d/);
  await expect(page.getByRole('button', {name: 'Undo'})).toBeDisabled();
});

test('leaving the page pauses, and pausing hides the board', async ({page}) => {
  await open(page);
  const setHidden = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', {value, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await expect(page.getByRole('timer')).toHaveText('0:01');
  await setHidden(true);
  const stopped = await page.getByRole('timer').textContent();
  await page.waitForTimeout(2200);
  await expect(page.getByRole('timer')).toHaveText(stopped!);
  await setHidden(false);
  await expect(page.getByRole('dialog', {name: 'Paused'})).toBeVisible();
  await expect(tileAt(page, 0)).toBeHidden();
  await page.waitForTimeout(1200);
  await expect(page.locator('.top-bar').getByRole('timer', {includeHidden: true})).toHaveText(stopped!);
  await page.screenshot({path: 'test-results/paused.png'});
  await page.getByRole('button', {name: 'Resume'}).click();
  await expect(tileAt(page, 0)).toBeVisible();
  await expect(page.getByRole('timer')).not.toHaveText(stopped!);
  await page.getByRole('button', {name: 'Pause'}).click();
  await expect(tileAt(page, 0)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(tileAt(page, 0)).toBeVisible();
});

const SCREENS = [['desktop', 1440, 900], ['phone', 390, 844], ['small-phone', 360, 640], ['tiny-phone', 320, 568],
  ['phone-side', 844, 390], ['phone-side-short', 667, 331]] as const;
for (const [name, width, height] of SCREENS) {
  test(`fits ${name}`, async ({page}) => {
    await page.setViewportSize({width, height});
    await open(page, 8);
    const {solution} = board(8);
    for (const blank of [0, 1, 2]) { await dragToBlank(page, solution[blank]!, blank); }
    await expect(tileAt(page, solution[2]!)).toBeInViewport({ratio: 1});
    await expect(page.getByRole('button', {name: /^Hint/})).toBeInViewport({ratio: 1});
    // the tier and the run's dots stay clear of the clock, and inside the bar
    const [bar, clock] = [(await page.locator('.top-bar').boundingBox())!, (await page.locator('.pause-clock').boundingBox())!];
    for (const mark of ['.tier-mark', '.run-mark']) {
      const box = (await page.locator(mark).boundingBox())!;
      expect(box.x + box.width).toBeLessThan(clock.x - 3);
      expect(box.y + box.height).toBeLessThanOrEqual(bar.y + bar.height);
    }
    const tops = await page.locator('.actions .game-button').evaluateAll(
      (all) => all.map((el) => Math.round(el.getBoundingClientRect().top)),
    );
    expect(new Set(tops).size).toBe(1); // the buttons fit in one row
    await page.mouse.move(1, 1);
    await page.getByRole('button', {name: 'Pause'}).click();
    await expect(page.getByRole('button', {name: 'Resume'})).toBeInViewport({ratio: 1});
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    await page.screenshot({path: `test-results/${name}.png`});
  });
}

for (const [name, width, height] of [
  ['desktop', 1280, 800], ['phone', 390, 844], ['tiny-phone', 320, 568], ['sideways', 844, 390],
] as const) {
  test(`a double tap on End run can't end it: ${name}`, async ({page}) => {
    await page.setViewportSize({width, height});
    await open(page);
    await page.getByRole('button', {name: 'Pause'}).click();
    await page.waitForTimeout(450); // the panel has landed
    const first = (await page.getByRole('button', {name: 'End run'}).boundingBox())!;
    await page.getByRole('button', {name: 'End run'}).click();
    await page.waitForTimeout(450);
    await page.screenshot({path: `test-results/end-run-${name}.png`});
    const second = (await page.getByRole('button', {name: 'End it'}).boundingBox())!;
    const keep = (await page.getByRole('button', {name: 'Keep playing'}).boundingBox())!;
    expect(Math.abs(second.y - keep.y)).toBeLessThan(5); // in one row
    expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
  });
}

test('Keep playing, asked from a scorecard, deals the next board', async ({page}) => {
  await open(page);
  await solve(page, startRun(0, SEED));
  await totalOnPanel(page);
  await page.getByRole('button', {name: 'Finish'}).click();
  await page.getByRole('button', {name: 'Keep playing'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await expect(page.locator('.tile--placed')).toHaveCount(0);
});

test('a run can stop early, without a medal', async ({page}) => {
  await open(page);
  await solve(page, startRun(0, SEED));
  const total = await totalOnPanel(page);
  // asked first, and Escape goes back to the score, already counted up
  await expect(page.getByRole('button', {name: 'Next board'})).toBeFocused();
  // Enter held down opens the question, but doesn't answer it
  await page.getByRole('button', {name: 'Finish'}).focus();
  await page.keyboard.down('Enter');
  const keepPlaying = page.getByRole('button', {name: 'Keep playing'});
  await expect(keepPlaying).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await page.waitForTimeout(450);
  await expect(keepPlaying).toBeFocused();
  await page.screenshot({path: 'test-results/end-run-xp.png'});
  await page.keyboard.press('Escape');
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true', {timeout: 300});
  await expect(page.locator('.score-total dd')).toHaveText(pointsText(total));
  await page.getByRole('button', {name: 'Finish'}).click();
  await page.getByRole('button', {name: 'End it'}).click();
  const panel = page.getByRole('dialog', {name: 'Run finished'});
  await expect(panel).toContainText('to earn a medal');
  await expect(page.locator('.run-total dd')).toHaveText(pointsText(total));
  await expect(page.locator('.medal')).toHaveCount(0);
  await page.waitForTimeout(500);
  await page.screenshot({path: 'test-results/run-stopped.png'});
});
