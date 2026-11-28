// US6: ゲームを追加し、間違いを直す（spec のストーリー 6 の受け入れシナリオ 1〜4、FR-004a、FR-006a）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const section = (page, name) => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });

test('ゲームを追加すると、直前のゲームの割り当てとハンデが引き継がれる', async ({ page }) => {
  const eventId = await seedEvent({
    gameCount: 3,
    lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }],
    players: [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1', handicap: 0 }],
    scores: [
      { playerId: 'p1', game: 1, rolls: [] },
      { playerId: 'p1', game: 2, rolls: [] },
      { playerId: 'p1', game: 3, rolls: [10], lane: 'l2', handicap: 35 },
    ],
  });
  await page.goto(`/#/e/${eventId}/admin`);
  await section(page, 'ゲーム').getByRole('button', { name: 'ゲームを追加' }).click();
  const assign = section(page, 'ゲームごとの割り当て');
  await expect(assign.getByRole('button', { name: 'ゲーム 4' })).toHaveAttribute('aria-pressed', 'true');
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('35');
  await expect(assign.getByLabel('山田 健 のレーン')).toHaveValue('l2');
  await expect.poll(async () => (await readScore(eventId, 'p1_4'))?.handicap).toBe(35);
});

test('フレームを直すと、確認が出て、累計点とランキングが計算し直される', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.accept(); });
  const eventId = await seedEvent({
    players: [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' }],
    scores: [{ playerId: 'p1', game: 1, rolls: [9, 0, 7, 2, 3, 3, 4, 4, 5, 4] }], // 9+9+6+8+9 = 41
  });
  await page.goto(`/#/e/${eventId}/admin`);
  const fix = section(page, '投球の修正');
  await expect(fix.locator('[data-total="p1"]')).toHaveText('41');
  await fix.locator('tr[data-player="p1"] td[data-frame="0"]').click();
  const editor = page.getByTestId('correction-editor');
  await expect(editor.getByTestId('correction-save')).toBeDisabled();
  await editor.locator('.keys button.big').click(); // ストライク
  await editor.getByTestId('correction-save').click();
  expect(dialogs.at(-1)).toContain('1 フレーム目を「X」に直しますか');
  // 後ろのフレームはずれずに残る: X(19) + 9 + 6 + 8 + 9 = 51
  await expect(fix.locator('[data-total="p1"]')).toHaveText('51');
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([10, 7, 2, 3, 3, 4, 4, 5, 4]);
  await page.goto(`/#/e/${eventId}`);
  await expect(page.locator('section.rank li[data-rank-player="p1"] .sc')).toContainText('51');
});

test('投球のあるメンバーが割り当てられたレーンは削除できず、割り当てを変えれば削除できる。投球は消えない', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const eventId = await seedEvent({
    lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }, { id: 'l3', name: '3' }],
    players: [
      { id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' },
      { id: 'p3', name: '鈴木 はな', family: '鈴木家', lane: 'l3' },
    ],
    scores: [
      { playerId: 'p1', game: 1, rolls: [9, 0] },
      { playerId: 'p3', game: 1, rolls: [10, 3] },
    ],
  });
  await page.goto(`/#/e/${eventId}/admin`);
  const lanes = section(page, 'レーン（3 本）');
  const del3 = page.locator('li[data-lane="l3"]').getByRole('button', { name: '削除' });
  await expect(del3).toBeDisabled();
  await expect(page.locator('li[data-lane="l3"]')).toContainText('先に割り当てを変えてください');

  await section(page, 'ゲームごとの割り当て').getByLabel('鈴木 はな のレーン').selectOption('l2');
  await expect(del3).toBeEnabled();
  await del3.click();
  await expect(page.getByRole('heading', { name: 'レーン（2 本）' })).toBeVisible();
  await expect.poll(async () => (await readScore(eventId, 'p3_1'))?.rolls).toEqual([10, 3]);
  await expect.poll(async () => (await readScore(eventId, 'p3_1'))?.lane).toBe('l2');
  expect(lanes).toBeTruthy();
});

test('最後のゲームに投球があると削除できず、無ければ削除できる', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  const eventId = await seedEvent({
    gameCount: 3,
    players: [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' }],
    scores: [
      { playerId: 'p1', game: 1, rolls: [] },
      { playerId: 'p1', game: 3, rolls: [5] },
    ],
  });
  await page.goto(`/#/e/${eventId}/admin`);
  const games = section(page, 'ゲーム');
  const del = page.locator('#delete-last-game');
  await expect(del).toBeDisabled();
  await expect(games).toContainText('ゲーム 3 には投球が記録されているため、削除できません。');

  // 投球を消してから（1 つ戻すの代わりに、修正で空にはできないので、データを入れ直す）
  await seedEvent({
    eventId, gameCount: 3,
    players: [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' }],
    scores: [{ playerId: 'p1', game: 1, rolls: [] }, { playerId: 'p1', game: 3, rolls: [] }],
  });
  await expect(del).toBeEnabled();
  await del.click();
  await expect(games).toContainText('いまのゲーム数: 2');
  await expect.poll(async () => await readScore(eventId, 'p1_3')).toBeNull();
});
