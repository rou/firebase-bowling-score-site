// US1: イベントを作って参加者に共有する（spec のストーリー 1 の受け入れシナリオ 1〜6）
import { test, expect } from '@playwright/test';
import { clearAll } from './fixtures.js';

const MEMBERS = [
  ['山田 健', '山田家', 0, '1'], ['山田 さき', '山田家', 10, '1'], ['山田 りく', '山田家', 30, '1'],
  ['佐藤 誠', '佐藤家', 0, '1'], ['佐藤 ゆう', '佐藤家', 20, '1'],
  ['鈴木 大輔', '鈴木家', 0, '2'], ['鈴木 えり', '鈴木家', 0, '2'], ['鈴木 はな', '鈴木家', 10, '2'],
  ['鈴木 そら', '鈴木家', 40, '2'], ['佐藤 みき', '佐藤家', 0, '2'],
];

function tomorrow() {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test.beforeEach(async () => { await clearAll(); });

test('イベントを作り、メンバーとレーンを登録し、QR コードで共有できる', async ({ page, browser }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/#/');

  // 1. イベントを作る
  await page.locator('#ev-name').fill('冬のボウリング大会');
  await page.locator('#ev-date').fill(tomorrow());
  await page.locator('#ev-games').fill('3');
  await page.getByRole('button', { name: 'イベントを作る' }).click();
  await expect(page).toHaveURL(/#\/e\/[^/]+\/admin/);
  await expect(page.getByRole('heading', { name: '冬のボウリング大会' })).toBeVisible();

  // 3. レーンを 2 本
  for (const n of ['1', '2']) {
    await page.locator('#new-lane-name').fill(n);
    await page.getByRole('button', { name: 'レーンを追加' }).click();
    await expect(page.getByRole('textbox', { name: `レーン ${n} の名前` })).toHaveValue(n);
  }

  // 2. メンバー 10 人・3 家族
  for (const [name, family, hc, lane] of MEMBERS) {
    await page.locator('#new-name').fill(name);
    await page.locator('#new-family').fill(family);
    await page.locator('#new-hc').fill(String(hc));
    await page.locator('#new-lane').selectOption({ label: `レーン ${lane}` });
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.getByRole('textbox', { name: `${name} の名前` })).toHaveValue(name);
  }
  await expect(page.getByRole('heading', { name: 'メンバー（10 人）' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '家族' })).toBeVisible();

  const assign = page.locator('section').filter({ has: page.getByRole('heading', { name: 'ゲームごとの割り当て' }) });

  // ゲーム 1 の割り当てを直してから、ゲーム 2 を初めて開くと、直した値が初期値になる
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('0');
  await assign.getByLabel('山田 健 のハンデ').fill('15');
  await assign.getByLabel('山田 健 のハンデ').press('Tab');
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('15');
  await page.waitForTimeout(500);

  await assign.getByRole('button', { name: 'ゲーム 2' }).click();
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('15');
  await expect(assign.getByLabel('鈴木 そら のレーン')).toHaveValue(/.+/);

  // 4・6. ゲーム 2 のハンデを変えても、ゲーム 1 は変わらない
  await assign.getByLabel('山田 健 のハンデ').fill('25');
  await assign.getByLabel('山田 健 のハンデ').press('Tab');
  await page.waitForTimeout(500);
  await assign.getByRole('button', { name: 'ゲーム 1' }).click();
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('15');
  await assign.getByRole('button', { name: 'ゲーム 2' }).click();
  await expect(assign.getByLabel('山田 健 のハンデ')).toHaveValue('25');

  // 5. 参加画面に QR コードと URL
  await page.getByRole('link', { name: '参加用 QR' }).click();
  await expect(page.getByRole('img', { name: '参加用 URL の QR コード' }).locator('svg')).toBeVisible();
  const url = (await page.locator('#share-url').textContent()).trim();
  expect(url).toMatch(/#\/e\/[^/]+$/);

  // 別の端末で URL を開くと、同じイベントのメンバーが見える
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto(url);
  await expect(p2.getByRole('heading', { name: '冬のボウリング大会' })).toBeVisible();
  for (const [name] of MEMBERS) await expect(p2.locator('[data-testid="sheets"]').getByText(name, { exact: true })).toBeVisible();
  await other.close();
});
