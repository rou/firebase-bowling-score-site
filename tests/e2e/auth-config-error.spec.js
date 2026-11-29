// 005: 匿名認証の設定の誤りでやり直し続けず、理由を伝える（specs/005-auth-config-error/）
// Emulator では本物の設定の誤りを作れないので、識別の要求に本番と同じ形の 400 を返して模す（research.md の R407）。
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

const SIGN_UP = '**/accounts:signUp*';
const CONFIG_TEXT = 'アプリの設定に問題があるため保存できません';
const UNKNOWN_TEXT = '端末を識別できていないため保存できません';

function dayOffset(days) {
  const d = new Date(Date.now() + days * 24 * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 識別の要求に 400 を返し、送られた回数を数える
 * @param {import('@playwright/test').Page} page
 * @param {string} message レスポンス本文の error.message
 */
async function failSignUp(page, message) {
  const counter = { count: 0 };
  await page.route(SIGN_UP, (route) => {
    counter.count += 1;
    return route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 400, message, errors: [{ message, domain: 'global', reason: 'invalid' }] } }),
    });
  });
  return counter;
}

const authBar = (page) => page.locator('[data-status="auth-error"]');

test.beforeEach(async () => { await clearAll(); });

test('匿名ログインが無効なら、帯に理由が出て、やり直さない（US1 の 1〜3、SC-401・SC-402）', async ({ page }) => {
  const counter = await failSignUp(page, 'ADMIN_ONLY_OPERATION');
  await page.goto('/#/');
  const bar = authBar(page);
  await expect(bar).toBeVisible({ timeout: 5000 });
  await expect(bar).toHaveAttribute('data-auth-phase', 'config-error');
  await expect(bar).toContainText(CONFIG_TEXT);
  await expect(bar.getByRole('button', { name: '読み込み直す' })).toBeVisible();

  // 閉じているときは手がかりを出さない
  const hint = bar.locator('[data-testid="auth-hint"]');
  await expect(hint).toBeHidden();
  await bar.getByText('詳しく').click();
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('匿名');
  await expect(bar).toContainText('エラーのコード: auth/admin-restricted-operation');

  // やり直しの間隔は 1・2・4・8 秒なので、10 秒たっても 1 回なら、やり直していない
  await page.waitForTimeout(10_000);
  expect(counter.count).toBe(1);
});

test('Authentication を始めていなければ、「始める」を促す（US1 の 3）', async ({ page }) => {
  await failSignUp(page, 'CONFIGURATION_NOT_FOUND');
  await page.goto('/#/');
  const bar = authBar(page);
  await expect(bar).toContainText(CONFIG_TEXT, { timeout: 5000 });
  await bar.getByText('詳しく').click();
  await expect(bar.locator('[data-testid="auth-hint"]')).toContainText('始める');
  await expect(bar).toContainText('auth/configuration-not-found');
});

test('設定の誤りの間に「イベントを作る」を押すと、1 秒以内に理由が出て、入力が残る（US1 の 4、SC-403）', async ({ page }) => {
  await failSignUp(page, 'ADMIN_ONLY_OPERATION');
  await page.goto('/#/');
  await expect(authBar(page)).toBeVisible({ timeout: 5000 });
  await page.locator('#ev-name').fill('冬のボウリング大会');
  await page.locator('#ev-date').fill(dayOffset(1));
  await page.locator('#ev-games').fill('3');
  const submit = page.getByRole('button', { name: 'イベントを作る' });
  await submit.click();
  await expect(page.locator('form [role="alert"]')).toContainText('アプリの設定に問題があるため保存できませんでした', { timeout: 1000 });
  await expect(page.locator('form [role="alert"]')).not.toContainText('通信できない');
  await expect(submit).toBeEnabled();
  await expect(page.locator('#ev-name')).toHaveValue('冬のボウリング大会');
});

test('設定の誤りの間の投球は送信待ちに残り、直して読み込み直すと送られる（FR-407、US1 の 5）', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await failSignUp(page, 'ADMIN_ONLY_OPERATION');
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(page.locator('[data-testid="pad-head"] b')).toHaveText('山田 健');
  await expect(authBar(page)).toBeVisible({ timeout: 5000 });
  // 「詳しく」を開いてから投球しても、帯の文は作り直されず、開いたまま（T020）
  await authBar(page).getByText('詳しく').click();
  await authBar(page).evaluate((node) => { node.dataset.marker = 'same'; });
  await page.locator('.keys button[data-pins="7"]:not(.big)').click();
  await expect(page.locator('[data-status="pending"]')).toHaveText('⏳ 送信待ち 1 件');
  await expect(authBar(page)).toHaveAttribute('data-marker', 'same');
  await expect(authBar(page).locator('[data-testid="auth-hint"]')).toBeVisible();

  // 設定を直した（横取りをやめた）あと、「読み込み直す」を押す
  await page.unroute(SIGN_UP);
  await authBar(page).getByRole('button', { name: '読み込み直す' }).click();
  await expect(authBar(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('[data-status="pending"]')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7]);
});

test('幅 360px で「詳しく」を開いても、ページ全体が横にずれない（憲章 I）', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await failSignUp(page, 'Requests from referer https://a-very-long-subdomain-name-for-testing.example.web.app/ are blocked.');
  await page.goto('/#/');
  const bar = authBar(page);
  await expect(bar).toBeVisible({ timeout: 5000 });
  await bar.getByText('詳しく').click();
  await expect(bar.locator('[data-testid="auth-hint"]')).toContainText('API キーの制限');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('識別の要求が通信できなければ、設定の問題の文は出さず、通信が戻れば識別して送る（US2 の 1・2、FR-408、SC-404）', async ({ page }) => {
  test.setTimeout(90_000);
  const eventId = await seedEvent(threePlayersOneLane());
  let aborted = 0;
  await page.route(SIGN_UP, (route) => { aborted += 1; return route.abort('internetdisconnected'); });
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(page.locator('[data-testid="pad-head"] b')).toHaveText('山田 健');
  await page.locator('.keys button[data-pins="9"]:not(.big)').click();
  await expect(page.locator('[data-status="pending"]')).toHaveText('⏳ 送信待ち 1 件');
  // やり直している（1 秒後・3 秒後…）が、設定の問題の文は出ない
  await expect.poll(() => aborted, { timeout: 10_000 }).toBeGreaterThanOrEqual(3);
  await expect(authBar(page)).toHaveCount(0);

  // 通信が戻る（横取りをやめる）と、操作しなくても識別が済み、送信待ちが送られる
  await page.unroute(SIGN_UP);
  await expect(page.locator('[data-status="pending"]')).toHaveCount(0, { timeout: 45_000 });
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([9]);
  await expect(authBar(page)).toHaveCount(0);
});

test('分からない失敗はやり直し続け、3 回続いたら識別できていないと出し、済めば消す（FR-411）', async ({ page }) => {
  test.setTimeout(90_000);
  const counter = await failSignUp(page, 'SOMETHING_UNEXPECTED');
  await page.goto('/#/');
  const bar = authBar(page);
  await expect(bar).toHaveAttribute('data-auth-phase', 'unknown-error', { timeout: 8000 });
  await expect(bar).toContainText(UNKNOWN_TEXT);
  expect(counter.count).toBeGreaterThanOrEqual(3);
  await bar.getByText('詳しく').click();
  await expect(bar).toContainText('エラーのコード: auth/something-unexpected');
  await expect(bar.locator('[data-testid="auth-hint"]')).toContainText('識別に失敗したとき');

  // やり直しは続いている
  const before = counter.count;
  await expect.poll(() => counter.count, { timeout: 15_000 }).toBeGreaterThan(before);

  // 失敗が止まると、次のやり直しで識別が済み、文が消える
  await page.unroute(SIGN_UP);
  await expect(bar).toHaveCount(0, { timeout: 45_000 });
});
