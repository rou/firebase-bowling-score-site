// 002: 通信を待つ操作で止まったままにしない（specs/002-connection-wait-feedback/）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

const WAIT_TEXT = '通信を待っています…';
const CREATE_FAILED = '通信できないため作れませんでした';

function dayOffset(days) {
  const d = new Date(Date.now() + days * 24 * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** トップ画面でフォームを埋める */
async function fillCreateForm(page, { name = '冬のボウリング大会', date = dayOffset(1), games = '3' } = {}) {
  await page.locator('#ev-name').fill(name);
  await page.locator('#ev-date').fill(date);
  await page.locator('#ev-games').fill(games);
}

/** 匿名認証が済むのを待てるようにしてから、トップ画面を開く */
async function openTopSignedIn(page) {
  const signedIn = page.waitForResponse((r) => r.url().includes(':9199/') && r.url().includes('signUp') && r.ok());
  await page.goto('/#/');
  await signedIn;
}

/**
 * 「イベントを作る」を押して、作れなかったと出るまでを確かめる（US1 のシナリオ 1・2、SC-101・SC-102、FR-104）
 * @param {import('@playwright/test').Page} page
 * @param {{ minMs?: number }} [opts] 失敗の文が出るまでの下限。上限（10 秒）で打ち切られる場合だけ 9 秒にする。
 *   ブラウザがオフラインのときは、SDK が自分のやり直しのあと 10 秒より前に失敗を返すことがある（research.md の R101）
 */
async function expectCreateTimesOut(page, { minMs = 0 } = {}) {
  const submit = page.getByRole('button', { name: 'イベントを作る' });
  const t0 = Date.now();
  await submit.click();
  await expect(page.getByRole('status').filter({ hasText: WAIT_TEXT })).toBeVisible({ timeout: 1000 });
  await expect(submit).toBeDisabled();
  await expect(page.locator('form [role="alert"]')).toContainText(CREATE_FAILED, { timeout: 15_000 });
  const elapsed = Date.now() - t0;
  expect(elapsed).toBeGreaterThanOrEqual(minMs);
  expect(elapsed).toBeLessThanOrEqual(12_000);
  await expect(page.getByRole('status').filter({ hasText: WAIT_TEXT })).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await expect(page.locator('#ev-name')).toHaveValue('冬のボウリング大会');
  await expect(page.locator('#ev-date')).toHaveValue(dayOffset(1));
  await expect(page.locator('#ev-games')).toHaveValue('3');
}

test.beforeEach(async () => { await clearAll(); });

test.describe('US1: イベントを作るとき', () => {
  test('認証が済まないときも、10 秒で作れなかったと出て、もう一度押せる（FR-107）', async ({ page }) => {
    await page.route('http://127.0.0.1:9199/**', (route) => route.abort());
    await page.goto('/#/');
    await fillCreateForm(page);
    await expectCreateTimesOut(page, { minMs: 9_000 });
    await expect(page).toHaveURL(/#\/$/);
  });

  test('途中で通信が切れたら、10 秒で作れなかったと出る。通信を戻すと作れる', async ({ page, context }) => {
    await openTopSignedIn(page);
    await fillCreateForm(page);
    await context.setOffline(true);
    await expectCreateTimesOut(page);

    await context.setOffline(false);
    await page.getByRole('button', { name: 'イベントを作る' }).click();
    await expect(page).toHaveURL(/#\/e\/[^/]+\/admin/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: '冬のボウリング大会' })).toBeVisible();
  });

  test('通信以外の理由（日付が過去）なら、待たずにすぐ理由が出る（FR-106）', async ({ page }) => {
    await openTopSignedIn(page);
    await fillCreateForm(page, { date: dayOffset(-3) });
    await page.getByRole('button', { name: 'イベントを作る' }).click();
    await expect(page.locator('form [role="alert"]')).toContainText('イベント日が過去のため作れません', { timeout: 1000 });
    await expect(page.getByRole('status').filter({ hasText: WAIT_TEXT })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'イベントを作る' })).toBeEnabled();
  });
});

const SAVE_WAIT = '保存しています… 通信を待っています';
const SAVE_FAILED = '通信できないため保存できませんでした';

/** 匿名認証が済むのを待ってから、そのページを開く */
async function openSignedIn(page, url) {
  const signedIn = page.waitForResponse((r) => r.url().includes(':9199/') && r.url().includes('signUp') && r.ok());
  await page.goto(url);
  await signedIn;
}

test.describe('US2: 幹事画面の操作', () => {
  test('メンバーの追加: 待つ通知、2 回目は実行しない、10 秒で保存できなかったと出る、もう一度押せる', async ({ page, context }) => {
    const eventId = await seedEvent(threePlayersOneLane());
    await openSignedIn(page, `/#/e/${eventId}/admin`);
    const heading = page.getByRole('heading', { name: /^メンバー（\d+ 人）$/ });
    await expect(heading).toHaveText('メンバー（3 人）');

    await context.setOffline(true);
    await page.locator('#new-name').fill('鈴木 はな');
    await page.locator('#new-family').fill('鈴木家');
    const add = page.getByRole('button', { name: '追加', exact: true });
    const t0 = Date.now();
    await add.click();
    const toasts = page.locator('#toasts');
    await expect(toasts.getByText(SAVE_WAIT)).toBeVisible({ timeout: 1000 });
    await expect(add).toBeDisabled();
    // ボタンが押せなくても、フォームは送れる。run() の key ではじかれること（FR-102）
    await page.locator('#new-name').evaluate((n) => n.form.requestSubmit());

    await expect(toasts.getByText(SAVE_FAILED)).toBeVisible({ timeout: 15_000 });
    expect(Date.now() - t0).toBeLessThanOrEqual(12_000);
    await expect(toasts.getByText(SAVE_WAIT)).toHaveCount(0);
    await expect(add).toBeEnabled();
    await expect(heading).toHaveText('メンバー（3 人）'); // FR-105
    await expect(page.locator('#new-name')).toHaveValue('鈴木 はな'); // FR-104

    // 通信を戻す。待つのをやめたあとで届くかどうかは不定（research.md の R103）なので、0 人か 1 人を確かめる
    await context.setOffline(false);
    await page.waitForTimeout(15_000);
    const text = await heading.textContent();
    expect(['メンバー（3 人）', 'メンバー（4 人）']).toContain(text);
    // 通信が戻って描き直されても、打った名前は残る（FR-104）
    await expect(page.locator('#new-name')).toHaveValue('鈴木 はな');
    if (text === 'メンバー（3 人）') {
      await add.click();
      await expect(heading).toHaveText('メンバー（4 人）');
    }
    await page.waitForTimeout(1000);
    await expect(heading).toHaveText('メンバー（4 人）');
  });

  test('割り当ての投球順を送信中に変え直すと、終わってから最後の値が保存される', async ({ page, context }) => {
    const eventId = await seedEvent(threePlayersOneLane());
    await openSignedIn(page, `/#/e/${eventId}/admin`);
    const order = page.locator('#as-order-p1');
    await expect(order).toHaveValue('1');

    await context.setOffline(true);
    await order.fill('3');
    await order.press('Tab');
    await expect(page.locator('#toasts').getByText(SAVE_WAIT)).toBeVisible({ timeout: 1000 });
    await order.fill('2');
    await order.press('Tab');
    await page.waitForTimeout(1000);
    await context.setOffline(false);

    await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.order, { timeout: 30_000 }).toBe(1);
    // 最後の値のあとに、前の値で上書きされないこと
    await page.waitForTimeout(3000);
    expect((await readScore(eventId, 'p1_1'))?.order).toBe(1);
  });
});

test.describe('FR-108・FR-109: 入力画面とゲームの準備', () => {
  test('オフラインで投球を入力しても警告が出ず、未準備のゲームは通信が戻ると操作なしで準備される', async ({ page, context }) => {
    const eventId = await seedEvent({ ...threePlayersOneLane(), gameCount: 2 });
    await openSignedIn(page, `/#/e/${eventId}/input/l1`);
    await expect(page.locator('[data-testid="pad-head"] b')).toHaveText('山田 健');
    const warn = page.locator('#toasts .toast-warn');

    // (a) 準備済みのゲーム 1 にオフラインで投球を 5 回
    await context.setOffline(true);
    await expect(page.locator('[data-status="offline"]')).toBeVisible();
    await page.locator('.keys button[data-pins="7"]:not(.big)').click();
    await page.locator('.keys button[data-pins="2"]:not(.big)').click();
    await page.locator('.keys button.big').click();
    await page.locator('.keys button[data-pins="3"]:not(.big)').click();
    await page.locator('.keys button[data-pins="4"]:not(.big)').click();
    await expect(page.locator('[data-total="p1"]')).toHaveText('9');

    // (b) オフラインのまま、まだ開いていないゲーム 2 へ
    await page.getByRole('button', { name: 'ゲーム 2' }).click();
    await page.waitForTimeout(12_000);
    await expect(warn).toHaveCount(0);

    // (c) 通信が戻ると、操作なしでゲーム 1 が同期され、ゲーム 2 が準備される
    await context.setOffline(false);
    await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls, { timeout: 60_000 }).toEqual([7, 2]);
    await expect.poll(async () => (await readScore(eventId, 'p1_2'))?.lane, { timeout: 30_000 }).toBe('l1');
    await expect(page.locator('[data-testid="pad-head"] b')).toHaveText('山田 健');
    await expect(warn).toHaveCount(0);
  });
});
