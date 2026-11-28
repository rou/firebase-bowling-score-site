// US5: 上書きされた側に知らせ、元に戻せる（FR-031）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

test('ほかの端末に上書きされたら通知が出て、「元に戻す」で戻せる', async ({ browser }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const a = await ctxA.newPage();
  const b = await ctxB.newPage();
  b.on('dialog', (d) => d.accept());

  // A（レーンの端末）が 7・2 を入力
  await a.goto(`/#/e/${eventId}/input/l1`);
  await a.locator('.keys button[data-pins="7"]:not(.big)').click();
  await a.locator('.keys button[data-pins="2"]:not(.big)').click();
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7, 2]);

  // B（幹事）が 1 フレーム目を 8・1 に直す
  await b.goto(`/#/e/${eventId}/admin`);
  const fix = b.locator('section').filter({ has: b.getByRole('heading', { name: '投球の修正' }) });
  await fix.locator('tr[data-player="p1"] td[data-frame="0"]').click();
  const editor = b.getByTestId('correction-editor');
  await editor.locator('.keys button[data-pins="8"]:not(.big)').click();
  await editor.locator('.keys button[data-pins="1"]:not(.big)').click();
  await editor.getByTestId('correction-save').click();
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([8, 1]);

  // A に通知が出る
  const toast = a.locator('.toast').filter({ hasText: 'ほかの端末の入力で置き換わりました' });
  await expect(toast).toBeVisible({ timeout: 10_000 });
  await expect(a.locator('[data-total="p1"]')).toHaveText('9');
  await expect(a.locator('tr[data-player="p1"] td[data-frame="0"] .mk')).toHaveText(['8', '1']);

  // 「元に戻す」で、A の入力（7・2）に戻る
  await toast.getByRole('button', { name: '元に戻す' }).click();
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7, 2]);
  await expect(b.locator('section').filter({ has: b.getByRole('heading', { name: '投球の修正' }) })
    .locator('tr[data-player="p1"] td[data-frame="0"] .mk')).toHaveText(['7', '2']);

  await ctxA.close();
  await ctxB.close();
});

test('ほかの端末で変更された投球は、「1 つ戻す」で取り消さずに知らせる（FR-015a）', async ({ browser }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const a = await ctxA.newPage();
  const b = await ctxB.newPage();
  b.on('dialog', (d) => d.accept());

  await a.goto(`/#/e/${eventId}/input/l1`);
  await a.locator('.keys button[data-pins="7"]:not(.big)').click();
  await a.locator('.keys button[data-pins="2"]:not(.big)').click();
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7, 2]);

  await b.goto(`/#/e/${eventId}/admin`);
  const fix = b.locator('section').filter({ has: b.getByRole('heading', { name: '投球の修正' }) });
  await fix.locator('tr[data-player="p1"] td[data-frame="0"]').click();
  const editor = b.getByTestId('correction-editor');
  await editor.locator('.keys button[data-pins="8"]:not(.big)').click();
  await editor.locator('.keys button[data-pins="1"]:not(.big)').click();
  await editor.getByTestId('correction-save').click();
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([8, 1]);

  await a.getByRole('button', { name: '1 つ戻す' }).click();
  await expect(a.locator('.toast').filter({ hasText: 'ほかの端末で変更されたため戻せません' })).toBeVisible({ timeout: 10_000 });
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([8, 1]);

  await ctxA.close();
  await ctxB.close();
});
