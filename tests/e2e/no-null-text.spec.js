// 009: 画面に「null」「undefined」という文字が出ない（spec の FR-801・FR-802・FR-804〜806、research.md の R805）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const BAD = [/\bnull\b/, /\bundefined\b/];

/** 要素の文字に、意味の無い文字が無いこと */
async function expectNoBadText(locator) {
  const text = await locator.innerText();
  for (const re of BAD) expect(text, `${re} が出ている`).not.toMatch(re);
}

/** 2 家族・1 レーン */
function twoFamilies() {
  const players = [
    { id: 'p1', name: '山田 健', family: '山田家', lane: 'l1', order: 0 },
    { id: 'p2', name: '佐藤 誠', family: '佐藤家', lane: 'l1', order: 1 },
  ];
  return {
    lanes: [{ id: 'l1', name: '1' }],
    players,
    scores: players.map((p) => ({ playerId: p.id, game: 1, rolls: [] })),
  };
}

const EXPIRED_NOTE = 'このイベントの編集期間は終わりました。閲覧だけできます。';

// R805 の 1: 編集期間内・期間後 × 家族 0 件・2 件
for (const expired of [false, true]) {
  for (const families of [0, 2]) {
    test(`幹事画面: ${expired ? '編集期間後' : '編集期間内'}・家族 ${families} 件で null が出ない`, async ({ page }) => {
      const id = await seedEvent({ expired, ...(families ? twoFamilies() : { lanes: [{ id: 'l1', name: '1' }] }) });
      await page.goto(`/#/e/${id}/admin`);
      await expect(page.getByRole('heading', { name: 'イベント', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: /^メンバー（/ })).toBeVisible();
      await expectNoBadText(page.locator('#app'));
      // FR-802: 出すべきものだけが出る
      await expect(page.getByText(EXPIRED_NOTE)).toHaveCount(expired ? 1 : 0);
      await expect(page.getByRole('heading', { name: '家族', exact: true })).toHaveCount(families ? 1 : 0);
    });
  }
}

// R805 の 2・4: メンバーを足して描き直したあとも出ない。中身が重ならない
test('幹事画面: メンバーを足して描き直したあとも null が出ず、中身が重ならない', async ({ page }) => {
  const id = await seedEvent({ lanes: [{ id: 'l1', name: '1' }] });
  await page.goto(`/#/e/${id}/admin`);
  await expect(page.getByRole('heading', { name: 'メンバー（0 人）' })).toBeVisible();
  await expectNoBadText(page.locator('#app'));

  await page.locator('#new-name').fill('山田 健');
  await page.locator('#new-family').fill('山田家');
  await page.getByRole('button', { name: '追加', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '山田 健 の名前' })).toHaveValue('山田 健');
  await expect(page.getByRole('heading', { name: '家族', exact: true })).toBeVisible();

  await expectNoBadText(page.locator('#app'));
  await expect(page.getByRole('heading', { name: /^メンバー（/ })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'イベント', exact: true })).toHaveCount(1);
});

// R805 の 3: ほかの画面・フッター・状態の帯
const PAGES = [
  ['閲覧', (id) => `/#/e/${id}`, (page) => page.getByTestId('sheets')],
  ['レーンを選ぶ画面', (id) => `/#/e/${id}/input`, (page) => page.getByRole('heading', { name: 'レーンを選んでください' })],
  ['入力', (id) => `/#/e/${id}/input/l1`, (page) => page.getByText('レーン 1', { exact: true }).first()],
  ['参加用 QR', (id) => `/#/e/${id}/share`, (page) => page.getByRole('heading', { name: '参加用の QR コード' })],
];

for (const [label, url, ready] of PAGES) {
  test(`${label}: 本文・フッター・状態の帯に null・undefined が出ない`, async ({ page }) => {
    const id = await seedEvent(twoFamilies());
    await page.goto(url(id));
    await expect(ready(page)).toBeVisible();
    await expect(page.locator('#footer a').first()).toBeVisible();
    await expectNoBadText(page.locator('#app'));
    await expectNoBadText(page.locator('#footer'));
    await expectNoBadText(page.locator('#status'));
  });
}

// R805 の 5: 文字は HTML として解釈されない
test('閲覧: 名前の HTML のような文字は、そのまま文字として出る', async ({ page }) => {
  const data = twoFamilies();
  data.players[0].name = '<b>山田</b> 健';
  const id = await seedEvent(data);
  await page.goto(`/#/e/${id}`);
  const sheets = page.getByTestId('sheets');
  await expect(sheets).toBeVisible();
  await expect(sheets.getByText('<b>山田</b> 健').first()).toBeVisible();
  await expect(sheets.locator('b')).toHaveCount(0);
});
