import {expect, Page, test} from '@playwright/test';
import {emptyPlacement} from '../src/engine/board';
import {findSolutions} from '../src/engine/hint';
import {startRun} from '../src/engine/run';
import {newStats} from '../src/engine/stats';
import {packRun} from '../src/save';

const press = (page: Page, name: string) => page.getByRole('button', {name, exact: true}).click();
const book = (page: Page) => page.getByRole('dialog', {name: 'Math book'});

for (const [name, width, height] of [
  ['desktop', 1280, 800], ['phone', 390, 844], ['small-phone', 360, 640], ['tiny-phone', 320, 568], ['sideways', 844, 390],
  ['short', 667, 331],
] as const) {
  test(`every page of the math book can be read during a board: ${name}`, async ({page}) => {
    test.setTimeout(40_000);
    await page.setViewportSize({width, height});
    await page.goto('/?tier=8&seed=7&board=5');
    await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
    await page.waitForTimeout(400);
    await page.screenshot({path: `test-results/book-${name}-bar.png`});
    // the clock has room between the title and the buttons
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [left, clock, right] = [await box('.top-left'), await box('.pause-clock'), await box('.top-right')];
    expect(left.x + left.width).toBeLessThanOrEqual(clock.x);
    expect(clock.x + clock.width).toBeLessThanOrEqual(right.x);
    expect(right.x + right.width).toBeLessThanOrEqual(width);
    await press(page, 'Math book');
    await expect(book(page)).toBeVisible();
    const next = page.getByRole('button', {name: 'Next page'});
    for (let k = 1; ; k++) {
      await page.waitForTimeout(400);
      await page.screenshot({path: `test-results/book-${name}-${k}.png`});
      for (const sheet of await page.locator('.book-page').all()) {
        expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
      await expect(page.getByRole('button', {name: 'Close'})).toBeInViewport({ratio: 1});
      if (await next.isDisabled()) { break; }
      await next.click();
    }
    await expect(page.getByRole('heading', {name: 'For the record'})).toBeVisible();
  });
}

test('the math book stops the clock, hides the board and keeps its place', async ({page}) => {
  await page.goto('/?tier=1&seed=7');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  const opener = page.getByRole('button', {name: 'Math book'});
  await opener.click();
  await expect(page.locator('.board')).toBeHidden();
  await expect(page.getByRole('button', {name: 'Play the tutorial'})).toHaveCount(0);
  const time = await page.getByRole('timer').textContent();
  await press(page, 'Order of operations');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', {name: 'Square roots'})).toBeVisible();
  await page.waitForTimeout(1300);
  await expect(page.getByRole('timer')).toHaveText(time!);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0); // and it isn't paused
  await expect(page.locator('.board')).toBeVisible();
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(page.getByRole('heading', {name: 'Square roots'})).toBeVisible();
});

test('fruit won goes on the sticker page', async ({page}) => {
  test.setTimeout(40_000);
  const run = startRun(0, 7);
  const STATS = 'cross-my-math/v2/stats';
  await page.goto('/');
  await page.evaluate((saved) => localStorage.setItem('cross-my-math/v2/run', saved), packRun({run, table: 5}));
  await page.reload();
  await press(page, 'Play');
  await press(page, 'Resume');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await press(page, 'Math book');
  await press(page, 'My stickers');
  await expect(page.locator('.sticker-missing')).toHaveCount(4);
  await press(page, 'Close');
  await page.waitForTimeout(320);
  for (const [blank, tile] of findSolutions(run.puzzle, emptyPlacement(run.puzzle))[0].entries()) {
    const from = (await page.locator(`[data-tile="${tile}"]`).boundingBox())!;
    const to = (await page.locator(`[data-blank="${blank}"]`).boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {steps: 3});
    await page.mouse.up();
  }
  await expect(page.getByRole('button', {name: 'Next board'})).toBeVisible();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STATS);
  expect(saved).toMatchObject({boards: 1, cleanLines: 8, hints: 0, squashed: 0, fruits: {cherries: 1, orange: 0}});
  // the counts come back after closing the game, and big ones fit
  await page.reload();
  await press(page, 'Play');
  await press(page, 'Resume');
  await press(page, 'Math book');
  await press(page, 'My stickers');
  await expect(page.locator('.sticker-sheet li').first()).toContainText('×1');
  await expect(page.locator('.sticker-missing')).toHaveCount(3);
  await page.waitForTimeout(400);
  await page.screenshot({path: 'test-results/stickers-one.png'});
  await page.evaluate(([key, stats]) => localStorage.setItem(key, stats), [STATS, JSON.stringify({
    ...newStats(), fruits: {cherries: 1204, orange: 85, grapes: 31, watermelon: 7}, squashed: 46, boards: 212, cleanLines: 1530, hints: 64,
    medals: {bronze: 12, silver: 5, gold: 1}, seconds: 151_000,
  })]);
  for (const [name, width, height] of [['desktop', 1280, 800], ['tiny-phone', 320, 568], ['short', 667, 331]] as const) {
    await page.setViewportSize({width, height});
    await page.reload();
    await press(page, 'Play');
    await press(page, 'Resume');
    await press(page, 'Math book');
    await press(page, 'My stickers');
    await page.waitForTimeout(400);
    await page.screenshot({path: `test-results/stickers-${name}.png`});
    if (width < 640) { await page.keyboard.press('ArrowRight'); }
    await expect(page.getByText('41 h 56 min')).toBeVisible();
    for (const sheet of await page.locator('.book-page').all()) {
      expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.waitForTimeout(400);
    await page.screenshot({path: `test-results/stickers-${name}-2.png`});
  }
});
