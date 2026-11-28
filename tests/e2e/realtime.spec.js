// US3: ほかの端末の入力が自動で反映される（SC-005）。閲覧画面には投球を記録するボタンが無い（FR-009a）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, threePlayersOneLane } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

test('入力画面の入力が、閲覧画面に 5 秒以内に反映される', async ({ browser }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  const a = await browser.newContext();
  const b = await browser.newContext();
  const input = await a.newPage();
  const viewer = await b.newPage();
  await viewer.goto(`/#/e/${eventId}`);
  await input.goto(`/#/e/${eventId}/input/l1`);
  await expect(viewer.locator('[data-total="p1"]')).toHaveText('0');
  await expect(viewer.locator('.keys')).toHaveCount(0);

  await input.locator('.keys button[data-pins="7"]:not(.big)').click();
  const t0 = Date.now();
  await input.locator('.keys button[data-pins="2"]:not(.big)').click();
  await expect(viewer.locator('[data-total="p1"]')).toHaveText('9', { timeout: 5000 });
  expect(Date.now() - t0).toBeLessThan(5000);
  await expect(viewer.locator('tr[data-player="p1"] td[data-frame="0"] .mk')).toHaveText(['7', '2']);

  await a.close();
  await b.close();
});
