// US4: 個人・家族のランキング（FR-022〜026）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

/** 合計が total（0〜90）になる、終わったゲーム */
function game(total) {
  const rolls = [];
  let rest = total;
  for (let f = 0; f < 10; f++) { const a = Math.min(9, rest); rest -= a; rolls.push(a, 0); }
  return rolls;
}

test.beforeEach(async () => { await clearAll(); });

test('個人・家族別・家族別（通算）の順位と点が、手計算と一致する', async ({ page }, info) => {
  const players = [
    { id: 'a', name: '山田 健', family: '山田家', lane: 'l1', handicap: 0 },
    { id: 'b', name: '山田 さき', family: '山田家', lane: 'l1', handicap: 10 },
    { id: 'c', name: '佐藤 誠', family: '佐藤家', lane: 'l1', handicap: 0 },
    { id: 'd', name: '佐藤 ゆう', family: '佐藤家', lane: 'l1', handicap: 20 },
  ];
  const eventId = await seedEvent({
    gameCount: 2,
    players,
    scores: [
      { playerId: 'a', game: 1, rolls: game(80) },
      { playerId: 'b', game: 1, rolls: game(60) },             // 60 + 10 = 70
      { playerId: 'c', game: 1, rolls: game(70) },
      { playerId: 'd', game: 1, rolls: [9, 0, 9, 0, 9, 0] },   // 途中: 27 + 20 = 47
      { playerId: 'a', game: 2, rolls: game(50) },
      { playerId: 'b', game: 2, rolls: game(40), handicap: 30 }, // ゲームごとのハンデ: 40 + 30 = 70
      { playerId: 'c', game: 2, rolls: game(90) },
      { playerId: 'd', game: 2, rolls: [], lane: null },       // 投げない
    ],
  });
  await page.goto(`/#/e/${eventId}?game=1`);
  const rank = page.locator('section.rank');

  // ゲーム 1 の個人: 山田 健 80、山田 さき 70、佐藤 誠 70、佐藤 ゆう 47（途中）
  await expect(rank.locator('li[data-rank-player]')).toHaveCount(4);
  await expect(rank.locator('li[data-rank-player] .no')).toHaveText(['★1位', '2位', '2位', '4位']);
  await expect(rank.locator('li[data-rank-player="a"] .sc')).toContainText('80');
  await expect(rank.locator('li[data-rank-player="b"] .sc')).toContainText('70');
  await expect(rank.locator('li[data-rank-player="b"] .sc small')).toHaveText('60 + ハンデ 10');
  await expect(rank.locator('li[data-rank-player="d"]')).toContainText('途中');

  // ゲーム 1 の家族別: 山田家 (80 + 70) / 2 = 75.0、佐藤家 (70 + 47) / 2 = 58.5（途中）
  await rank.getByRole('button', { name: '家族別', exact: true }).click();
  await expect(rank.locator('li[data-rank-family="山田家"] .sc')).toContainText('75.0');
  await expect(rank.locator('li[data-rank-family="佐藤家"] .sc')).toContainText('58.5');
  await expect(rank.locator('li[data-rank-family="佐藤家"]')).toContainText('途中');
  await expect(rank.locator('li[data-rank-family] .no')).toHaveText(['★1位', '2位']);

  // 通算の家族別: 山田家 (80 + 70 + 50 + 70) / 4 = 67.5、佐藤家 (70 + 47 + 90) / 3 = 69.0
  await rank.getByRole('button', { name: '家族別（通算）' }).click();
  await expect(rank.locator('li[data-rank-family="佐藤家"] .sc')).toContainText('69.0');
  await expect(rank.locator('li[data-rank-family="山田家"] .sc')).toContainText('67.5');
  await expect(rank.locator('li[data-rank-family] .who')).toHaveText([/佐藤家/, /山田家/]);

  // iPad の横向きでは、ランキングが右の列に出る
  if (info.project.name === 'ipad-landscape') {
    const sheets = await page.getByTestId('sheets').boundingBox();
    const side = await rank.boundingBox();
    expect(side.x).toBeGreaterThan(sheets.x + sheets.width - 1);
  }
});

test('入力画面でも、iPad の横向きでは左にスコア表と入力パッド、右にランキング', async ({ page }, info) => {
  test.skip(info.project.name !== 'ipad-landscape', 'iPad の横向きだけで確かめる');
  const eventId = await seedEvent({
    players: [{ id: 'a', name: '山田 健', family: '山田家', lane: 'l1' }],
    scores: [{ playerId: 'a', game: 1, rolls: [] }],
  });
  await page.goto(`/#/e/${eventId}/input/l1`);
  const pad = await page.locator('.pad').boundingBox();
  const sheet = await page.locator('.sheet-scroll').boundingBox();
  const rank = await page.locator('section.rank').boundingBox();
  expect(rank.x).toBeGreaterThan(pad.x + pad.width - 1);
  expect(rank.x).toBeGreaterThan(sheet.x + sheet.width - 1);
  expect(Math.abs(pad.x - sheet.x)).toBeLessThan(2);
});
