// US3: スマホでスコア表を見る（FR-020、SC-008、憲章の品質ゲート: 360px と 768px、ライトとダーク）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

// マスの記号は data-mark で確かめる（ストライク・スペアは絵になるので。010 の FR-914）
const marksOf = (loc) => loc.evaluateAll((ns) => ns.map((n) => n.dataset.mark));

const strikeGame = Array(12).fill(10);
const mixed = [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1];

async function seed() {
  return seedEvent({
    lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }],
    players: [
      { id: 'p1', name: '山田 健太郎', family: '山田家', lane: 'l1', handicap: 0, order: 0 },
      { id: 'p2', name: '佐藤 誠', family: '佐藤家', lane: 'l1', handicap: 10, order: 1 },
      { id: 'p3', name: '鈴木 はな', family: '鈴木家', lane: 'l2', handicap: 20, order: 0 },
    ],
    scores: [
      { playerId: 'p1', game: 1, rolls: strikeGame },
      { playerId: 'p2', game: 1, rolls: mixed },
      { playerId: 'p3', game: 1, rolls: [9, 0, 7] },
    ],
  });
}

test.beforeEach(async () => { await clearAll(); });

for (const scheme of ['light', 'dark']) {
  test(`ページ全体が横にずれず、名前と合計が見えたまま 10 フレームが読める（${scheme}）`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    const eventId = await seed();
    await page.goto(`/#/e/${eventId}`);
    await expect(page.locator('[data-total="p1"]')).toHaveText('300');
    await expect(page.locator('[data-total="p2"]')).toHaveText('167');

    // ページ全体は横にずれない
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);

    const scroller = page.locator('.sheet-scroll').first();
    const sizes = await scroller.evaluate((n) => ({ sw: n.scrollWidth, cw: n.clientWidth }));
    const width = page.viewportSize().width;
    if (width >= 768) {
      // 768px 以上では、表はスクロールしない
      expect(sizes.sw).toBeLessThanOrEqual(sizes.cw);
    }

    // 表を右端までスクロールしても、名前と合計の列は見えている
    for (const pos of ['start', 'end']) {
      await scroller.evaluate((n, p) => { n.scrollLeft = p === 'start' ? 0 : n.scrollWidth; }, pos);
      const box = await scroller.boundingBox();
      const name = await page.locator('tr[data-player="p1"] .c-name').boundingBox();
      const total = await page.locator('[data-total="p1"]').boundingBox();
      expect(name.x).toBeGreaterThanOrEqual(box.x - 1);
      expect(total.x + total.width).toBeLessThanOrEqual(box.x + box.width + 1);
      expect(total.x).toBeGreaterThan(name.x + name.width - 1);
    }

    // 10 フレーム目の記号と累計点は、横スクロールで読める（16px 以上）
    await scroller.evaluate((n) => { n.scrollLeft = n.scrollWidth; });
    const f10 = page.locator('tr[data-player="p2"] td[data-frame="9"]');
    await expect.poll(() => marksOf(f10.locator('.mk'))).toEqual(['X', '8', '1']);
    await expect(f10.locator('.cum')).toHaveText('167');
    const fs = await f10.locator('.mk[data-mark="8"]').evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
    expect(fs).toBeGreaterThanOrEqual(16);
    const fBox = await f10.boundingBox();
    const tBox = await page.locator('[data-total="p2"]').boundingBox();
    expect(fBox.x + fBox.width).toBeLessThanOrEqual(tBox.x + 1);

    await page.screenshot({ path: info.outputPath(`viewer-${scheme}.png`), fullPage: true });
  });
}

test('ボーナス待ちの累計点は空欄、記号は X・/・- で出る', async ({ page }) => {
  const eventId = await seedEvent({
    players: [{ id: 'p1', name: 'A', family: 'X', lane: 'l1' }],
    scores: [{ playerId: 'p1', game: 1, rolls: [10, 0, 10] }],
  });
  await page.goto(`/#/e/${eventId}`);
  const row = page.locator('tr[data-player="p1"]');
  await expect.poll(() => marksOf(row.locator('td[data-frame="0"] .mk'))).toEqual(['', 'X']);
  await expect.poll(() => marksOf(row.locator('td[data-frame="1"] .mk'))).toEqual(['-', '/']);
  await expect(row.locator('td[data-frame="0"] .cum')).toHaveText('20');
  await expect(row.locator('td[data-frame="1"] .cum')).toHaveText('');
});

test('家族で絞り込むと、その家族だけが出る', async ({ page }) => {
  const eventId = await seed();
  await page.goto(`/#/e/${eventId}`);
  await page.locator('#flt-family').selectOption('佐藤家');
  await expect(page.locator('[data-testid="sheets"] tr[data-player]')).toHaveCount(1);
  await expect(page.locator('[data-testid="sheets"] tr[data-player="p2"]')).toBeVisible();
  await expect(page).toHaveURL(/family=/);
  await page.reload();
  await expect(page.locator('[data-testid="sheets"] tr[data-player]')).toHaveCount(1);
});
