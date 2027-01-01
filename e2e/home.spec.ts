import {expect, Page, test} from '@playwright/test';
import {emptyPlacement} from '../src/engine/board';
import {IScore} from '../src/engine/game';
import {findSolutions} from '../src/engine/hint';
import {IProfile, newProfile} from '../src/engine/profile';
import {clearBoard, IRun, nextBoard, runTotal, startRun} from '../src/engine/run';
import {IProgress, packRun} from '../src/save';
import {pointsText} from '../src/user-interface/points';
import {fullRack, syncRack} from '../src/user-interface/rack';

const SCORE: IScore = {cleanCount: 8, clean: 800, fruits: [], fruit: 0, time: 200, total: 1000};
const SIZES = [['desktop', 1280, 800], ['phone', 390, 844], ['small-phone', 360, 640], ['sideways', 844, 390]] as const;

/** Puts a profile and a run in storage, once, as if left from an earlier visit. */
async function visit(page: Page, {profile, run, progress}: {profile?: IProfile; run?: IRun; progress?: IProgress}) {
  await page.goto('/');
  await page.evaluate(([savedProfile, savedRun]) => {
    if (savedProfile) { localStorage.setItem('cross-my-math/v2/profile', savedProfile); }
    localStorage.setItem('cross-my-math/v2/learned', '["tutorial","powers","mystery"]');
    if (savedRun) { localStorage.setItem('cross-my-math/v2/run', savedRun); }
  }, [profile && JSON.stringify(profile), run && packRun({run, table: 5, progress})]);
  await page.reload();
}
/** A board with all but its last square filled. */
function almost(run: IRun) {
  const solution = findSolutions(run.puzzle, emptyPlacement(run.puzzle))[0] as number[];
  const placement = solution.map((tile, blank) => (blank < 7 ? tile : null));
  const progress: IProgress = {
    placement, history: [], pinned: [], spoiled: placement.map(() => false), hintsUsed: 0,
    rack: syncRack(fullRack(8), placement), seconds: 75,
  };
  return {progress, last: solution[7]};
}
async function middle(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}
async function drag(page: Page, tile: number, blank: number) {
  await page.waitForTimeout(350);
  await page.mouse.move(...await middle(page, `[data-tile="${tile}"]`));
  await page.mouse.down();
  await page.mouse.move(...await middle(page, `[data-blank="${blank}"]`), {steps: 3});
  await page.mouse.up();
}
const press = (page: Page, name: string) => page.getByRole('button', {name, exact: true}).click();
/** Goes back to the saved board, and waits for it to be put down. */
async function resume(page: Page) {
  await press(page, 'Resume');
  await expect(page.locator('.screen--game')).toBeVisible();
  await page.waitForTimeout(450);
}
const saved = (page: Page, key: string) => page.evaluate((name) => (
  JSON.parse(localStorage.getItem(`cross-my-math/v2/${name}`) ?? 'null')
), key);

test('a fruit on the title is squashed when pressed, and another takes its place', async ({page}) => {
  await page.goto('/');
  const fruit = page.locator('.title-sticker').first();
  const before = (await fruit.getAttribute('data-fruit'))!;
  await fruit.click();
  await expect(fruit).toHaveClass(/sticker--lost/);
  await expect(fruit).not.toHaveClass(/sticker--lost/);
  await expect(fruit).not.toHaveAttribute('data-fruit', before);
});

test('a loose tile on the title hops when pressed, no higher if pressed again in mid-air, and settles', async ({page}) => {
  await page.goto('/');
  await page.waitForTimeout(1200); // everything has landed
  for (const tile of await page.locator('.title-tile').all()) {
    const face = tile.locator('.tile-face');
    // its middle, which tilting doesn't move
    const height = async () => { const box = (await face.boundingBox())!; return box.y + box.height / 2; };
    const before = await height();
    const peak = (presses: number) => tile.evaluate(async (el, times) => {
      const wait = (ms: number) => new Promise((done) => { setTimeout(done, ms); });
      const press = () => el.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
      for (let k = 1; k < times; k++) { press(); await wait(80); }
      press();
      const hop = el.firstElementChild!.getAnimations().at(-1)!;
      hop.pause();
      hop.currentTime = 124;
      const box = el.firstElementChild!.getBoundingClientRect();
      hop.play();
      return box.y + box.height / 2;
    }, presses);
    const once = await peak(1);
    expect(once).toBeLessThan(before - 10);
    await page.waitForTimeout(600);
    expect(await height()).toBeCloseTo(before, 0);
    expect(Math.abs(await peak(4) - once)).toBeLessThan(1);
    await page.waitForTimeout(600);
    expect(await height()).toBeCloseTo(before, 0);
    await tile.click(); // nothing is in the way of a real press
    expect(await face.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  }
});

test('a new player: title, home with one tier open, and a run that waits for them', async ({page}) => {
  test.setTimeout(30_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', {name: 'Cross My Math'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Play', exact: true})).toBeFocused();
  await page.keyboard.press('Enter');
  await press(page, 'Skip'); // the tutorial
  await expect(page.locator('.tier--locked')).toHaveCount(7);
  await press(page, 'Play Numbers to 10');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await drag(page, 2, 3);
  await page.waitForTimeout(350);
  const at = await middle(page, '[data-tile="2"]');
  const table = await page.locator('.app').getAttribute('data-table');
  await page.reload();
  await press(page, 'Play');
  const offer = page.getByRole('dialog', {name: 'Run in progress'});
  await expect(offer).toContainText('Board 1 of 5');
  await page.keyboard.press('Escape'); // it has to be answered
  await expect(offer).toBeVisible();
  await resume(page);
  await expect(page.locator('.tile--placed')).toHaveCount(1);
  expect(await middle(page, '[data-tile="2"]')).toEqual(at);
  expect(await page.locator('.app').getAttribute('data-table')).toBe(table);
  // ending it from the pause panel asks first, Escape goes back there, and Keep playing goes on with the board
  await press(page, 'Pause');
  await press(page, 'End run');
  await expect(page.getByRole('dialog', {name: 'End this run?'})).toContainText('earns no XP');
  await page.waitForTimeout(450);
  await page.screenshot({path: 'test-results/end-run.png'});
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'Paused'})).toBeVisible();
  await press(page, 'End run');
  await press(page, 'Keep playing');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.tile--placed')).toHaveCount(1);
  await press(page, 'Pause');
  await press(page, 'End run');
  await press(page, 'End it');
  // home, with nothing to answer
  await expect(page.locator('.screen--home')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await saved(page, 'run')).toBeNull();
  expect(await saved(page, 'profile')).toBeNull(); // nothing was earned
  expect(errors).toEqual([]);
});

test('a board closed on its scorecard is kept, and the run goes on from the next', async ({page}) => {
  test.setTimeout(30_000);
  const run = startRun(0, 7);
  const {progress, last} = almost(run);
  await visit(page, {run, progress});
  await press(page, 'Play');
  await resume(page);
  await expect(page.getByRole('timer')).toHaveText(/^1:1\d$/); // the clock goes on from where it was
  await drag(page, last, 7);
  await expect.poll(async () => (await saved(page, 'run')).results.length).toBe(1); // at once, before the scorecard
  const {points} = (await saved(page, 'run')).results[0];
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true', {timeout: 8000});
  await expect(page.locator('.score-total dd')).toHaveText(pointsText(points));
  await page.reload();
  await press(page, 'Play');
  await expect(page.getByRole('dialog')).toContainText('Board 2 of 5');
  await page.waitForTimeout(450);
  await page.screenshot({path: 'test-results/home-resume.png'});
  await resume(page);
  await expect(page.locator('.run-mark')).toHaveAttribute('aria-label', /^Board 2 of 5/);
  await expect(page.locator('.tile--placed')).toHaveCount(0);
});

test('finishing a run collects its XP, goes up two levels, and opens two tiers', async ({page}) => {
  test.setTimeout(40_000);
  let run = startRun(0, 7);
  // 230 XP or so: enough to pass level 3
  for (let k = 0; k < 4; k++) { run = nextBoard(clearBoard(run, {...SCORE, total: 7000})); }
  const {progress, last} = almost(run);
  await visit(page, {profile: {...newProfile(), xp: 70}, run, progress});
  await press(page, 'Play');
  await resume(page);
  await drag(page, last, 7);
  await expect(page.locator('.score-total')).toHaveAttribute('data-done', 'true', {timeout: 8000});
  await press(page, 'See your run');
  await expect(page.getByRole('dialog', {name: 'Run finished'}).getByRole('img', {name: 'Gold medal'})).toBeVisible();
  await expect(page.locator('.clipboard-subtitle')).toHaveText('Numbers to 10');
  await page.waitForTimeout(700);
  await page.screenshot({path: 'test-results/home-run-panel.png'});
  await press(page, 'Collect XP');
  for (const [level, tier] of [[2, 'Numbers to 10, powers and roots'], [3, 'Numbers to 25']] as const) {
    const panel = page.getByRole('dialog', {name: `Level ${level}`});
    await expect(panel).toContainText(tier);
    await expect(page.locator('.tier--new')).toHaveCount(level - 2);
    await page.waitForTimeout(1200);
    await page.screenshot({path: `test-results/level-${level}.png`});
    await press(page, 'Got it');
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.tier--new')).toHaveCount(2);
  await expect(page.locator('.tier--locked')).toHaveCount(5);
  await expect(page.locator('.tier-best')).toHaveCount(1);
  await page.waitForTimeout(1600);
  await page.screenshot({path: 'test-results/home-unlocked.png'});
  // collected once only
  const {xp} = await saved(page, 'profile');
  await page.reload();
  await press(page, 'Play');
  await expect(page.getByRole('heading', {name: 'Level 3'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await saved(page, 'profile')).xp).toBe(xp);
});

test('a finished run closed before its XP was collected still pays', async ({page}) => {
  let run = clearBoard(startRun(0, 7), SCORE);
  for (let k = 0; k < 4; k++) { run = clearBoard(nextBoard(run), SCORE); }
  await visit(page, {run});
  await press(page, 'Play');
  await press(page, 'Collect XP');
  await expect.poll(async () => (await saved(page, 'profile')).xp).toBe(36);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45');
});

for (const [name, width, height] of [...SIZES, ['tiny-phone', 320, 568]] as const) {
  test(`a new best score gets a sticker on the run panel, and clean boards are marked: ${name}`, async ({page}) => {
    await page.setViewportSize({width, height});
    const score = {...SCORE, total: 1650};
    let run = clearBoard(startRun(0, 7), score);
    for (let k = 1; k < 5; k++) { run = clearBoard(nextBoard(run), {...score, cleanCount: k % 2 ? 5 : 8}); }
    const total = runTotal(run.results);
    const withBest = (points: number): IProfile => ({
      xp: 0, best: newProfile().best.map((_, tier) => (tier ? null : {score: points, medal: 'gold'})),
    });
    await visit(page, {profile: withBest(total), run}); // only as good as the best
    await press(page, 'Play');
    await expect(page.locator('.run-total dd')).toHaveText(pointsText(total));
    await expect(page.locator('.best-sticker')).toHaveCount(0);
    await expect(page.locator('.run-line dt')).toHaveText(['Board 1CLEAN!', 'Board 2', 'Board 3CLEAN!', 'Board 4', 'Board 5CLEAN!']);
    const contents = () => page.locator('.clipboard-paper').evaluate((el) => el.scrollHeight);
    const plain = await contents();
    const tall = await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight);
    await visit(page, {profile: withBest(total - 1), run});
    await press(page, 'Play');
    await expect(page.getByRole('img', {name: 'New best!'})).toBeVisible();
    // while it waits to land it's drawn bigger, which mustn't give the paper a scrollbar
    expect(await contents()).toBe(plain);
    await page.waitForTimeout(1400); // it has landed
    await page.screenshot({path: `test-results/new-best-${name}.png`});
    expect(await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight)).toBe(tall);
    // the stamps are scattered, but never over a board's number or its score
    for (const line of await page.locator('.run-line:has(.run-stamp)').all()) {
      const stamp = (await line.locator('.run-stamp').boundingBox())!;
      const number = await line.locator('dt').evaluate((dt) => {
        const range = document.createRange();
        range.setStart(dt, 0);
        range.setEndBefore(dt.querySelector('.run-stamp')!);
        return range.getBoundingClientRect().right;
      });
      expect(stamp.x).toBeGreaterThan(number);
      expect(stamp.x + stamp.width).toBeLessThan((await line.locator('dd').boundingBox())!.x);
    }
    // on the paper, and clear of the medal and the button. It's round, so its tilted box is bigger than it is
    const [x, y] = await middle(page, '.best-sticker');
    const radius = 0.475 * await page.locator('.best-sticker').evaluate((el) => el.clientWidth);
    const paper = (await page.locator('.clipboard-paper').boundingBox())!;
    expect(x + radius).toBeLessThan(paper.x + paper.width);
    expect(y + radius).toBeLessThan(paper.y + paper.height);
    for (const selector of ['.run-medal .medal', '.clipboard-buttons button']) {
      const box = (await page.locator(selector).boundingBox())!;
      const across = x - Math.min(Math.max(x, box.x), box.x + box.width);
      const down = y - Math.min(Math.max(y, box.y), box.y + box.height);
      expect(Math.hypot(across, down)).toBeGreaterThan(radius);
    }
  });
}

/** Every panel about a run in play says where it has got to in the same words, and still fits. */
async function expectProgress(page: Page, name: string, picture: string) {
  await expect(page.getByRole('dialog', {name}).locator('.clipboard-subtitle')).toHaveText('Board 2 of 5 · Run so far: 1,000');
  const before = page.viewportSize()!;
  for (const [screen, width, height] of SIZES) {
    await page.setViewportSize({width, height});
    await page.waitForTimeout(500);
    await page.screenshot({path: `test-results/${picture}-${screen}.png`});
    const tall = await page.locator('.clipboard').evaluate((el: HTMLElement) => el.offsetHeight);
    if (screen === 'sideways') { expect(tall).toBeLessThanOrEqual(height); } else { expect(tall).toBe(448); }
  }
  await page.setViewportSize(before);
}

test('ending a waiting run from home asks first, then pays', async ({page}) => {
  await visit(page, {run: nextBoard(clearBoard(startRun(0, 7), SCORE))});
  await press(page, 'Play');
  await expectProgress(page, 'Run in progress', 'resume-run');
  await press(page, 'End run');
  await expect(page.getByRole('dialog')).toContainText('collect the XP from the board');
  await expectProgress(page, 'End this run?', 'end-run-score');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'Run in progress'})).toBeVisible();
  await press(page, 'End run');
  await press(page, 'Keep playing'); // straight to the board
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await press(page, 'Pause');
  await press(page, 'End run');
  await press(page, 'End it');
  await press(page, 'Collect XP');
  await expect.poll(async () => (await saved(page, 'profile')).xp).toBe(7);
  expect(await saved(page, 'run')).toBeNull();
});

test('an address with a board in it leaves the saved run alone', async ({page}) => {
  const run = nextBoard(clearBoard(startRun(0, 7), SCORE));
  await visit(page, {run});
  const before = await saved(page, 'run');
  await page.goto('/?tier=3&seed=5');
  await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
  await press(page, 'Pause');
  await press(page, 'End run');
  await press(page, 'End it');
  await expect(page.getByRole('dialog', {name: 'Run in progress'})).toContainText('Board 2 of 5');
  expect(await saved(page, 'run')).toEqual(before);
});

test('the developer tools preview the score panels, and save nothing', async ({page}) => {
  await visit(page, {profile: newProfile()});
  await page.goto('/?dev');
  await press(page, 'Developer tools');
  await press(page, 'Score: Clean');
  await expect(page.getByRole('dialog', {name: 'Board solved'})).toContainText('Board 3 of 5');
  await press(page, 'Next board');
  await press(page, 'Final score: Silver, new best');
  await expect(page.getByRole('img', {name: 'Silver medal'})).toBeVisible();
  await expect(page.getByRole('img', {name: 'New best!'})).toBeVisible();
  await press(page, 'Collect XP');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await saved(page, 'profile')).xp).toBe(0);
  expect(await saved(page, 'run')).toBeNull();
});

test('the developer tools fill a board and set XP', async ({page}) => {
  await page.goto('/?dev');
  await expect(page.getByRole('button', {name: 'Developer tools'})).toBeVisible();
  await page.keyboard.press('`');
  await press(page, 'Play');
  await press(page, 'Skip');
  await expect(page.locator('.screen--home')).toBeVisible();
  await press(page, 'Unlock all');
  await expect(page.locator('.tier--locked')).toHaveCount(0);
  await page.getByRole('button', {name: 'Numbers to 50', exact: true}).click();
  await press(page, 'Fill all but one');
  await expect(page.locator('.tile--placed')).toHaveCount(7);
});

const best = (['gold', 'silver', 'bronze', 'gold', null, null, null, null] as const).map((medal, k) => (
  medal && {score: 11234 - k * 1000, medal}
));
for (const [name, width, height] of SIZES) {
  test(`title and home fit ${name}`, async ({page}) => {
    await page.setViewportSize({width, height});
    await visit(page, {profile: {xp: 1300, best}});
    await expect(page.getByRole('button', {name: 'Play', exact: true})).toBeInViewport({ratio: 1});
    await expect(page.locator('.title-board')).toBeInViewport({ratio: 1});
    await page.waitForTimeout(1200);
    await page.screenshot({path: `test-results/title-${name}.png`});
    await press(page, 'Play');
    await expect(page.locator('.badge')).toBeInViewport({ratio: 1});
    const paper = page.locator('.home-paper');
    expect(await paper.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    if (name === 'desktop' || name === 'phone') { expect(await paper.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0); }
    await page.waitForTimeout(1500);
    await page.screenshot({path: `test-results/home-${name}.png`});
    await page.locator('.tier').last().scrollIntoViewIfNeeded();
    await expect(page.locator('.tier').last()).toBeInViewport({ratio: 0.95});
  });
}

for (const [name, width, height] of [['upright', 390, 844], ['sideways', 844, 390]] as const) {
  test(`a phone held ${name} never zooms out to fit what is flying in or out`, async ({browser, baseURL}) => {
    const context = await browser.newContext({baseURL, viewport: {width, height}, isMobile: true, hasTouch: true});
    const page = await context.newPage();
    // phones widen the page to fit anything past its edge, so watch its width on every frame
    await page.addInitScript(() => {
      const seen = new Set<number>();
      Object.assign(window, {seen});
      const look = () => {
        seen.add(window.innerWidth);
        if (document.documentElement) { seen.add(document.documentElement.scrollWidth); }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto('/');
    await press(page, 'Play');
    await press(page, 'Skip');
    await expect(page.locator('.screen--home')).toBeVisible();
    await page.waitForTimeout(1500);
    await press(page, 'Play Numbers to 10');
    await expect(page.locator('main')).toHaveAttribute('data-dealt', 'true');
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => [...(window as unknown as {seen: Set<number>}).seen])).toEqual([width]);
    await context.close();
  });
}

for (const [name, width, height] of [...SIZES, ['tiny-phone', 320, 568]] as const) {
  test(`the title's About panel has the version and credits: ${name}`, async ({page}) => {
    await page.setViewportSize({width, height});
    await page.goto('/');
    const button = page.getByRole('button', {name: /^About · v\d+\.\d+\.\d+$/});
    await expect(button).toBeInViewport({ratio: 1});
    // clear of Play
    const [about, play] = [(await button.boundingBox())!, (await page.getByRole('button', {name: 'Play', exact: true}).boundingBox())!];
    expect(about.y >= play.y + play.height || about.x >= play.x + play.width).toBe(true);
    await page.waitForTimeout(1100);
    await page.screenshot({path: `test-results/title-about-${name}.png`});
    await button.click();
    const panel = page.getByRole('dialog', {name: 'About Cross My Math'});
    await expect(panel).toContainText('Nick Hart');
    await expect(panel).toContainText(/Version \d+\.\d+\.\d+/);
    await expect(panel.getByRole('link', {name: 'Math Crossword'})).toHaveAttribute('href', /nickhart31\.github\.io/);
    await page.waitForTimeout(450);
    await expect(panel.getByRole('button', {name: 'Close'})).toBeInViewport({ratio: 1});
    await page.screenshot({path: `test-results/about-${name}.png`});
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
  });
}
