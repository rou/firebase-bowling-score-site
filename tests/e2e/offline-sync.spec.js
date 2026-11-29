// US5: 電波が切れても入力を続ける（spec のストーリー 5 の受け入れシナリオ 1〜4、SC-006）
// Service Worker を確かめるため、本番用にビルドしたもの（vite preview、テスト用の 4174 番。playwright.config.js）を使う。
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

const PREVIEW = 'http://127.0.0.1:4174';

test.beforeEach(async () => { await clearAll(); });

test('オフラインで入力し、再読み込みしても残り、通信が戻ると自動で同期される', async ({ browser }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const input = await ctxA.newPage();
  const viewer = await ctxB.newPage();

  await input.goto(`${PREVIEW}/#/e/${eventId}/input/l1`);
  await expect(input.locator('[data-testid="pad-head"] b')).toHaveText('山田 健');
  // Service Worker がこのページを受け持つまで待つ（アプリ本体のキャッシュ）
  await input.evaluate(async () => { await navigator.serviceWorker.ready; });
  await input.reload();
  await expect.poll(() => input.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(input.locator('[data-status="synced"]')).toBeVisible();

  await viewer.goto(`${PREVIEW}/#/e/${eventId}`);
  await expect(viewer.locator('[data-total="p1"]')).toHaveText('0');

  // 1. オフラインでも入力でき、その場で計算される
  await ctxA.setOffline(true);
  await expect(input.locator('[data-status="offline"]')).toBeVisible();
  await input.locator('.keys button[data-pins="7"]:not(.big)').click();
  await input.locator('.keys button[data-pins="2"]:not(.big)').click();
  await input.locator('.keys button.big').click(); // 佐藤 誠: ストライク
  await expect(input.locator('[data-total="p1"]')).toHaveText('9');

  // 2. オフラインと、送信待ちの件数が分かる
  await expect(input.locator('[data-status="pending"]')).toHaveText('⏳ 送信待ち 3 件');

  // 4. 同期の前に再読み込みしても、入力は消えない
  await input.reload();
  await expect(input.locator('[data-total="p1"]')).toHaveText('9');
  await expect(input.locator('[data-status="pending"]')).toHaveText('⏳ 送信待ち 3 件');
  await expect(viewer.locator('[data-total="p1"]')).toHaveText('0');

  // 3. 通信が戻ると、操作しなくても同期され、送信待ちの表示が消える
  await ctxA.setOffline(false);
  await expect(input.locator('[data-status="pending"]')).toHaveCount(0, { timeout: 60_000 });
  await expect(viewer.locator('[data-total="p1"]')).toHaveText('9', { timeout: 10_000 });
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7, 2]);
  await expect.poll(async () => (await readScore(eventId, 'p2_1'))?.rolls).toEqual([10]);

  await ctxA.close();
  await ctxB.close();
});

test('閲覧画面は、オフラインでも最後に受け取ったスコアを表示したまま「オフライン」と出す', async ({ browser }) => {
  const eventId = await seedEvent({ ...threePlayersOneLane(), scores: [{ playerId: 'p1', game: 1, rolls: [10, 10] }] });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${PREVIEW}/#/e/${eventId}`);
  await expect.poll(() => page.locator('tr[data-player="p1"] td[data-frame="1"] .mk').evaluateAll((ns) => ns.map((n) => n.dataset.mark))).toEqual(['', 'X']);
  await ctx.setOffline(true);
  await expect(page.locator('[data-status="offline"]')).toBeVisible();
  await expect.poll(() => page.locator('tr[data-player="p1"] td[data-frame="1"] .mk').evaluateAll((ns) => ns.map((n) => n.dataset.mark))).toEqual(['', 'X']);
  await ctx.close();
});
