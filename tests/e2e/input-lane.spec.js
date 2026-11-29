// US2: レーンで投球をすばやく入力する（spec のストーリー 2 の受け入れシナリオ 1〜9）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const digit = (page, v) => page.locator(`.keys button[data-pins="${v}"]:not(.big)`);
const big = (page) => page.locator('.keys button.big');
// まとめたボタンの状態は、印（data-mark）と名前で確かめる（010 の FR-914）
async function expectBig(page, mark) {
  await expect(big(page)).toHaveAttribute('data-mark', mark);
  await expect(big(page).locator('.big-label')).toHaveText(mark === 'X' ? 'ストライク' : 'スペア');
}
const current = (page) => page.locator('[data-testid="pad-head"] b');
async function tap(page, v) {
  if (v === 'X' || v === '/') await big(page).click();
  else await digit(page, v).click();
}

test('1 レーン 3 人の 1 ゲームを、ボタンとキーボードで入力できる', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');

  // 1. 1 投目は 0〜9 と X を押せる
  for (let v = 0; v <= 9; v++) await expect(digit(page, v)).toBeEnabled();
  await expectBig(page, 'X');
  await expect(big(page)).toBeEnabled();

  // 2. 7 本の後は 0〜2 と / だけ
  await tap(page, 7);
  await expect(page.locator('[data-testid="pad-head"]')).toContainText('1 フレーム 2 投目・残り 3 本');
  for (let v = 0; v <= 2; v++) await expect(digit(page, v)).toBeEnabled();
  for (let v = 3; v <= 9; v++) await expect(digit(page, v)).toBeDisabled();
  await expectBig(page, '/');

  // 6. 1 つ戻す
  await page.getByRole('button', { name: '1 つ戻す' }).click();
  await expect(page.locator('[data-testid="pad-head"]')).toContainText('1 フレーム 1 投目・残り 10 本');
  await expect(current(page)).toHaveText('山田 健');

  // 8. 行をタップすると、入力する人を切り替えられる
  await page.locator('tr[data-player="p3"]').click();
  await expect(current(page)).toHaveText('山田 さき');
  await page.locator('tr[data-player="p1"]').click();
  await expect(current(page)).toHaveText('山田 健');

  // 3・4. 1〜9 フレーム: 山田 健 = X、佐藤 誠 = 5 /、山田 さき = - -（キーボード）
  for (let f = 1; f <= 9; f++) {
    if (f === 1) await tap(page, 'X'); else await page.keyboard.press('x');
    await expect(current(page)).toHaveText('佐藤 誠');
    await tap(page, 5);
    await tap(page, '/');
    await expect(current(page)).toHaveText('山田 さき');
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    await expect(current(page)).toHaveText('山田 健');
    await expect(page.locator('[data-testid="pad-head"]')).toContainText(`${f + 1} フレーム 1 投目`);
  }

  // 5. 10 フレーム目: X X X（3 投目あり）
  await page.keyboard.press('x');
  await expect(page.locator('[data-testid="pad-head"]')).toContainText('10 フレーム 2 投目・残り 10 本');
  await expectBig(page, 'X');
  await page.keyboard.press('x');
  await page.keyboard.press('x');
  await expect(current(page)).toHaveText('佐藤 誠');
  // スペアの後は 3 投目がある
  await tap(page, 5);
  await page.keyboard.press('/');
  await expect(page.locator('[data-testid="pad-head"]')).toContainText('10 フレーム 3 投目・残り 10 本');
  await tap(page, 5);
  await expect(current(page)).toHaveText('山田 さき');
  // オープンなら 3 投目は無い
  await tap(page, 3);
  await tap(page, 4);
  await expect(page.getByTestId('game-over')).toHaveText('このゲームは終了');
  for (let v = 0; v <= 9; v++) await expect(digit(page, v)).toBeDisabled();

  // 9. 合計点
  await expect(page.locator('[data-total="p1"]')).toHaveText('300');
  await expect(page.locator('[data-total="p2"]')).toHaveText('150');
  await expect(page.locator('[data-total="p3"]')).toHaveText('7');

  // サーバーにも rolls だけが保存される
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual(Array(12).fill(10));
  await expect.poll(async () => (await readScore(eventId, 'p2_1'))?.rolls).toEqual(Array(21).fill(5));
  await expect.poll(async () => (await readScore(eventId, 'p3_1'))?.rolls).toEqual([...Array(18).fill(0), 3, 4]);
  const doc = await readScore(eventId, 'p1_1');
  expect(Object.keys(doc).sort()).toEqual(['game', 'handicap', 'lane', 'order', 'playerId', 'rolls', 'updatedAt', 'updatedBy']);
});

test('Backspace で 1 つ戻すと、前の人のフレームに戻る', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  await tap(page, 'X');
  await expect(current(page)).toHaveText('佐藤 誠');
  await page.keyboard.press('Backspace');
  await expect(current(page)).toHaveText('山田 健');
  await expect(page.locator('[data-total="p1"]')).toHaveText('0');
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([]);
});

test('前に選んだレーンを覚えていて、次からはそのレーンで開く', async ({ page }) => {
  const eventId = await seedEvent({ ...threePlayersOneLane(), lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }] });
  await page.goto(`/#/e/${eventId}/input`);
  await page.locator('[data-lane-link="l1"]').click();
  await expect(current(page)).toHaveText('山田 健');
  await page.goto(`/#/e/${eventId}`);
  await page.goto(`/#/e/${eventId}/input`);
  await expect(page).toHaveURL(new RegExp(`/input/l1$`));
});
