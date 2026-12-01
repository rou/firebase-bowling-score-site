// 013（Issue #23）: 入力パッドのボタンを押してから離すまでの間に描き直されても、押した入力が記録される（FR-1207、research.md の R1206）。
// 押下（mouse.down）と離す（mouse.up）の間に、ページから store.refresh() を呼んで、必ず描き直しを入れる。
// 開発サーバーでは /src/data/session.js をページから import() でき、アプリと同じ store に触れる（rapid-input.spec.js と同じ）。
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const DIGIT = (v) => `.keys button[data-pins="${v}"]:not(.big)`;
const BIG = '.keys button.big';
const UNDO = '.keys button[data-undo]';
const head = (page) => page.locator('[data-testid="pad-head"]');
const current = (page) => page.locator('[data-testid="pad-head"] b');

/** 押した要素と見出しに印を付ける。描き直しのあとに、押した要素が同じまま残ったか・見出しが描き直されたかを見る */
async function markProbe(page, selector) {
  await page.evaluate((selector) => {
    document.querySelector(selector).__probe = true;
    document.querySelector('[data-testid="pad-head"]')?.setAttribute('data-stale', '1');
  }, selector);
}
async function readProbe(page, selector) {
  return page.evaluate((selector) => ({
    same: document.querySelector(selector)?.__probe === true,
    redrawn: !document.querySelector('[data-testid="pad-head"][data-stale]'),
  }), selector);
}

/** selector のボタンの真ん中を押し、離す前に store.refresh() で描き直してから離す */
async function pressWithRedraw(page, eventId, selector) {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await markProbe(page, selector);
  await page.mouse.down();
  await page.evaluate(async (eventId) => {
    const { getSession } = await import('/src/data/session.js');
    getSession(eventId).store.refresh();
  }, eventId);
  const probe = await readProbe(page, selector);
  await page.mouse.up();
  expect(probe.redrawn, '押している間に描き直しが入った').toBe(true);
  return probe;
}

const rollsOf = (eventId, docId) => async () => (await readScore(eventId, docId))?.rolls;

test('1 投目の数字を押している途中に描き直されても、記録される', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  const probe = await pressWithRedraw(page, eventId, DIGIT(5));
  await expect(head(page)).toContainText('1 フレーム 2 投目・残り 5 本');
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([5]);
  expect(probe.same, '押したボタンは同じ要素のまま').toBe(true);
});

test('スペアを押している途中に描き直されても、残りの本数で記録される', async ({ page }) => {
  const seed = threePlayersOneLane();
  seed.scores[0].rolls = [5];
  const eventId = await seedEvent(seed);
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(head(page)).toContainText('1 フレーム 2 投目・残り 5 本');
  const probe = await pressWithRedraw(page, eventId, BIG);
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([5, 5]);
  await expect(current(page)).toHaveText('佐藤 誠');
  expect(probe.same).toBe(true);
});

test('ストライクを押している途中に描き直されても、記録されて次の人に進む', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  const probe = await pressWithRedraw(page, eventId, BIG);
  await expect(current(page)).toHaveText('佐藤 誠');
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([10]);
  expect(probe.same).toBe(true);
});

test('「1 つ戻す」を押している途中に描き直されても、直前の投球が取り消される', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await page.locator(DIGIT(7)).click();
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([7]);
  const probe = await pressWithRedraw(page, eventId, UNDO);
  await expect(head(page)).toContainText('1 フレーム 1 投目・残り 10 本');
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([]);
  expect(probe.same).toBe(true);
});

test('続けて入力しても、押すたびの描き直しで投球がずれない', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  await pressWithRedraw(page, eventId, BIG); // 山田 健: X
  await expect(current(page)).toHaveText('佐藤 誠');
  await pressWithRedraw(page, eventId, DIGIT(5)); // 佐藤 誠: 5
  await pressWithRedraw(page, eventId, BIG); // 佐藤 誠: /
  await expect(current(page)).toHaveText('山田 さき');
  await pressWithRedraw(page, eventId, DIGIT(3)); // 山田 さき: 3
  await pressWithRedraw(page, eventId, DIGIT(4)); // 山田 さき: 4
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([10]);
  await expect.poll(rollsOf(eventId, 'p2_1')).toEqual([5, 5]);
  await expect.poll(rollsOf(eventId, 'p3_1')).toEqual([3, 4]);
});

test('まとめたボタンの絵を押している間に、ほかの端末の入力でスペアに変わっても、離した時点のスペアで記録される', async ({ page, browser }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  const ICON = `${BIG} svg`;
  const box = await page.locator(ICON).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await markProbe(page, ICON);
  await page.mouse.down();

  // もう 1 つの端末が、同じ人の 1 投目に 5 を入れる
  const other = await browser.newContext();
  const b = await other.newPage();
  await b.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(b)).toHaveText('山田 健');
  await b.locator(DIGIT(5)).click();
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([5]);

  // 押している側にも届き、まとめたボタンがスペアに変わってから離す
  await expect(head(page)).toContainText('1 フレーム 2 投目・残り 5 本');
  await expect(page.locator(BIG)).toHaveAttribute('data-mark', '/');
  const probe = await readProbe(page, ICON);
  await page.mouse.up();
  await expect.poll(rollsOf(eventId, 'p1_1')).toEqual([5, 5]);
  expect(probe.redrawn).toBe(true);
  expect(probe.same, '押した絵は同じ要素のまま').toBe(true);
  await other.close();
});
