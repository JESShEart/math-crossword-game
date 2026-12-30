import {expect, Page, test} from '@playwright/test';
import {startRun} from '../src/engine/run';
import {packRun} from '../src/save';

const press = (page: Page, name: string) => page.getByRole('button', {name, exact: true}).click();
const learned = (page: Page) => page.evaluate(() => localStorage.getItem('cross-my-math/v2/learned'));
const note = (page: Page) => page.locator('.lesson-note');
const card = (page: Page) => page.locator('.lesson-card');

async function middle(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}
async function drag(page: Page, tile: number, blank: number) {
  await page.waitForTimeout(350);
  await page.mouse.move(...await middle(page, `[data-tile="${tile}"] .tile-face`));
  await page.mouse.down();
  await page.mouse.move(...await middle(page, `[data-blank="${blank}"]`), {steps: 3});
  await page.mouse.up();
}
async function startTutorial(page: Page) {
  await page.goto('/');
  await press(page, 'Play');
  await press(page, 'Show me how');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
}

for (const [name, width, height] of [
  ['desktop', 1280, 800], ['phone', 390, 844], ['small-phone', 360, 640], ['tiny-phone', 320, 568], ['sideways', 844, 390],
  ['short', 667, 331],
] as const) {
  test(`a new player is walked through a board: ${name}`, async ({page}) => {
    test.setTimeout(40_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({width, height});
    await startTutorial(page);
    const moves = [
      [3, 0, 'Drag the 6', 'Make the math work'], [4, 1, 'Drag the 8', 'Order of operations'], [2, 2, 'Drag the 5', 'make a mistake'],
      [0, 2, 'Drag the 3', 'Red means wrong'], [2, 3, 'last two tiles', 'Fixed!'], [1, 4, 'orange', ''],
    ] as const;
    for (const [k, [tile, blank, says, first]] of moves.entries()) {
      if (k === 2) {
        await expect(card(page)).toContainText('Gold stars');
        await page.waitForTimeout(450);
        await page.screenshot({path: `test-results/tutorial-${name}-stars.png`});
        await expect(page.getByRole('button', {name: 'Got it'})).toBeInViewport({ratio: 1});
        await press(page, 'Got it');
      }
      if (first) {
        // read in the middle of the screen, then kept at the bottom
        await expect(card(page)).toContainText(first);
        await expect(note(page)).toHaveCount(0);
        await page.waitForTimeout(450);
        await page.screenshot({path: `test-results/tutorial-${name}-${k + 1}-card.png`});
        const math = page.locator('.lesson-math');
        if (await math.count()) { expect(await math.evaluate((p) => p.scrollWidth <= p.clientWidth)).toBe(true); }
        await expect(page.getByRole('button', {name: 'Got it'})).toBeInViewport({ratio: 1});
        await press(page, 'Got it');
        await expect(card(page)).toHaveCount(0);
      }
      await expect(page.locator('.lesson-dark')).toHaveCount(k < 4 ? 1 : 0);
      await expect(page.locator('.well--open')).toHaveCount(0); // the dark has a still ring of its own
      await expect(note(page)).toContainText(says);
      await page.waitForTimeout(650);
      await page.screenshot({path: `test-results/tutorial-${name}-${k + 1}.png`});
      // the note must cover neither the board nor the rack, nor run off the screen
      const paper = (await note(page).locator('p').boundingBox())!;
      const rack = (await page.locator('.rack').boundingBox())!;
      expect(paper.y).toBeGreaterThanOrEqual(rack.y + rack.height);
      expect(paper.y + paper.height).toBeLessThanOrEqual(height);
      expect(paper.x).toBeGreaterThanOrEqual(0);
      expect(paper.x + paper.width).toBeLessThanOrEqual(width);
      if (k === 0) {
        await drag(page, 4, 0); // not the tile it asked for
        await expect(page.locator('.tile--placed')).toHaveCount(0);
        await drag(page, 3, 2); // nor the square
        await expect(page.locator('.tile--placed')).toHaveCount(0);
      }
      await drag(page, tile, blank);
      if (k === 2) {
        await expect(page.locator('[data-look="bad"]')).toHaveCount(2);
        await expect(page.locator('.sticker--lost')).toHaveAttribute('data-fruit', 'cherries');
        await page.waitForTimeout(350);
        await page.screenshot({path: `test-results/tutorial-${name}-squash.png`});
      }
    }
    await expect(page.getByRole('dialog', {name: 'You\'ve got it!'})).toBeVisible();
    await page.waitForTimeout(450);
    await page.screenshot({path: `test-results/tutorial-${name}-done.png`});
    await expect(page.getByRole('button', {name: 'Start playing'})).toBeInViewport({ratio: 1});
    await press(page, 'Start playing');
    // straight on to a first run, not home
    await expect(page.locator('.screen--game main')).toHaveAttribute('data-dealt', 'true');
    expect(await learned(page)).toBe('["tutorial"]');
    expect(await page.evaluate(() => localStorage.getItem('cross-my-math/v2/profile'))).toBeNull();
    expect(errors).toEqual([]);
  });
}

for (const [name, width, height] of [['tiny-phone', 320, 568], ['short', 667, 331]] as const) {
  test(`losing the last fruit offers another go: ${name}`, async ({page}) => {
    test.setTimeout(40_000);
    await page.setViewportSize({width, height});
    await startTutorial(page);
    const gotIt = async (title: string) => {
      await expect(card(page)).toContainText(title);
      await press(page, 'Got it');
    };
    for (const [tile, blank, ...titles] of [
      [3, 0, 'Make the math work'], [4, 1, 'Order of operations'], [2, 2, 'Gold stars', 'make a mistake'], [0, 2, 'Red means wrong'],
    ] as const) {
      for (const title of titles) { await gotIt(title); }
      await drag(page, tile, blank);
    }
    await gotIt('Fixed!');
    const orange = page.locator('.sticker[data-fruit="orange"]');
    const lose = async () => {
      await drag(page, 2, 4);
      await expect(orange).toHaveClass(/sticker--lost/);
      await expect(card(page)).toHaveCount(0); // not before the squash has been seen
      await expect(card(page)).toContainText('There goes the orange!');
    };
    await lose();
    await page.waitForTimeout(450);
    await page.screenshot({path: `test-results/tutorial-${name}-orange-lost.png`});
    await expect(page.getByRole('button', {name: 'Keep going'})).toBeInViewport({ratio: 1});
    await expect(page.getByRole('button', {name: 'Try again'})).toBeFocused();
    await press(page, 'Try again');
    await expect(page.locator('.tile--placed')).toHaveCount(3);
    await expect(orange).not.toHaveClass(/sticker--lost/);
    await expect(note(page)).toContainText('last two tiles');
    await page.waitForTimeout(650);
    await page.screenshot({path: `test-results/tutorial-${name}-orange-back.png`});
    await lose();
    await press(page, 'Keep going');
    await expect(note(page)).toContainText('Not quite');
    await drag(page, 1, 4); // swaps the 5 back to the rack
    await expect(note(page)).toContainText('Finish the board');
    await expect(card(page)).toHaveCount(0);
    await drag(page, 2, 3);
    await expect(page.getByRole('dialog', {name: 'You\'ve got it!'})).toBeVisible();
  });
}

test('the tutorial can be done by keyboard', async ({page}) => {
  await startTutorial(page);
  const gotIt = async (title: string, next?: string) => {
    await expect(card(page)).toContainText(title);
    await expect(page.getByRole('button', {name: 'Got it'})).toBeFocused();
    await page.keyboard.press('Enter');
    if (next) { await expect(card(page)).toContainText(next); } else { await expect(card(page)).toHaveCount(0); }
  };
  const keys = async (...names: string[]) => { for (const name of names) { await page.keyboard.press(name); } };
  const placed = page.locator('.tile--placed');
  await gotIt('Make the math work');
  await keys('ArrowRight'); // starts on the tile it asks for
  await keys('ArrowLeft', 'Space'); // not that tile
  await expect(page.locator('.tile--held')).toHaveCount(0);
  await keys('ArrowRight', 'Space', 'Space');
  await expect(placed).toHaveCount(1);
  await gotIt('Order of operations');
  await keys('Space', 'Space');
  await gotIt('Gold stars', 'make a mistake');
  await gotIt('make a mistake');
  await keys('Space', 'Space');
  await gotIt('Red means wrong');
  await keys('ArrowLeft', 'Space', 'Space');
  await gotIt('Fixed!');
  await keys('ArrowRight', 'Space', 'Space', 'Space', 'Space');
  await expect(page.getByRole('dialog', {name: 'You\'ve got it!'})).toBeVisible();
});

test('the tutorial is offered until it is answered, and stays on the home screen', async ({page}) => {
  await page.goto('/');
  await press(page, 'Play');
  await page.waitForTimeout(450);
  await page.screenshot({path: 'test-results/tutorial-offer.png'});
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await press(page, 'Play');
  await press(page, 'Show me how');
  await press(page, 'Got it');
  await press(page, 'Skip');
  await press(page, 'Math book');
  await press(page, 'Play the tutorial');
  await press(page, 'Got it');
  await expect(note(page)).toContainText('Drag the 6');
  await press(page, 'Skip');
  await expect(page.locator('.screen--home')).toBeVisible();
  await page.reload();
  await press(page, 'Play');
  await expect(page.locator('.screen--home')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('parentheses are explained before the first board that has them', async ({page}) => {
  await page.goto('/');
  // tier 3 with seed 12 has them on its last row
  await page.evaluate((run) => localStorage.setItem('cross-my-math/v2/run', run), packRun({run: startRun(2, 12), table: 5}));
  await page.reload();
  await press(page, 'Play');
  await press(page, 'Resume');
  await expect(page.getByRole('dialog', {name: 'Parentheses'})).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({path: 'test-results/news-parens.png'});
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'false');
  await press(page, 'Got it');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await expect(page.locator('.paren')).toHaveText(['(', ')']);
  await page.screenshot({path: 'test-results/parens.png'});
  expect(await learned(page)).toBe('["parens"]');
});

test('powers and the mystery tile are explained once, with the clock stopped', async ({page}) => {
  await page.goto('/');
  await page.evaluate((run) => localStorage.setItem('cross-my-math/v2/run', run), packRun({run: startRun(1, 7, 4), table: 5}));
  await page.reload();
  await press(page, 'Play'); // a run is waiting, so they aren't new
  await press(page, 'Resume');
  for (const [title, picture] of [['Powers and roots', 'powers'], ['The mystery tile', 'mystery']]) {
    await expect(page.getByRole('dialog', {name: title})).toBeVisible();
    await page.waitForTimeout(700);
    await page.screenshot({path: `test-results/news-${picture}.png`});
    await expect(page.locator('main')).toHaveAttribute('data-dealt', 'false');
    await expect(page.getByRole('timer')).toHaveText('0:00');
    await press(page, 'Got it');
  }
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  expect(await learned(page)).toBe('["powers","mystery"]');
  await page.reload();
  await press(page, 'Play');
  await press(page, 'Resume');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
