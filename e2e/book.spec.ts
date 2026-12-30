import {expect, Page, test} from '@playwright/test';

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
    await expect(page.getByRole('heading', {name: 'Using it well'})).toBeVisible();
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
