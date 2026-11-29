// 007: 上部の表示を整理する（spec の US1〜US4、research.md の R607）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

/** 4 ゲーム・2 レーン・各レーン 3 人。ゲーム 1 に投球あり */
async function seed() {
  const names = [['p1', '山田 健', '山田家'], ['p2', '山田 さき', '山田家'], ['p3', '佐藤 誠', '佐藤家'],
    ['p4', '佐藤 ゆい', '佐藤家'], ['p5', '鈴木 はな', '鈴木家'], ['p6', '鈴木 大地', '鈴木家']];
  const players = names.map(([id, name, family], i) => ({ id, name, family, lane: i < 3 ? 'l1' : 'l2', order: i % 3 }));
  return seedEvent({
    gameCount: 4,
    lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }],
    players,
    scores: players.map((p, i) => ({ playerId: p.id, game: 1, rolls: i % 2 ? [7, 2, 10] : [10, 9, 1] })),
  });
}

const PAGES = [
  ['viewer', (id) => `/#/e/${id}`],
  ['input-pick', (id) => `/#/e/${id}/input`],
  ['input', (id) => `/#/e/${id}/input/l1`],
  ['admin', (id) => `/#/e/${id}/admin`],
  ['share', (id) => `/#/e/${id}/share`],
];

const footer = (page) => page.locator('#footer');
const topNav = (page) => page.locator('header nav');

async function ready(page) {
  await expect(page.locator('main h1')).toHaveText('テストのイベント');
}

// US2: フッター（FR-602・FR-604・FR-604a）
test('イベントの画面の最後のフッターに「幹事」「参加用 QR」があり、今いる画面だけが示される', async ({ page }) => {
  const id = await seed();
  for (const [name, url] of PAGES) {
    await page.goto(url(id));
    await ready(page);
    const admin = footer(page).getByRole('link', { name: '幹事', exact: true });
    const share = footer(page).getByRole('link', { name: '参加用 QR', exact: true });
    await expect(admin, name).toBeVisible();
    await expect(share, name).toBeVisible();
    if (name === 'admin') await expect(admin).toHaveAttribute('aria-current', 'page');
    else await expect(admin, name).not.toHaveAttribute('aria-current', /.*/);
    if (name === 'share') await expect(share).toHaveAttribute('aria-current', 'page');
    else await expect(share, name).not.toHaveAttribute('aria-current', /.*/);
    // フッターは main の後（画面に固定しない。R601・R602）
    const pos = await footer(page).evaluate((f) => getComputedStyle(f).position);
    expect(pos).toBe('static');
  }
});

test('フッターのリンクで、参加用 QR と幹事の画面に移れる', async ({ page }) => {
  const id = await seed();
  await page.goto(`/#/e/${id}`);
  await ready(page);
  await footer(page).getByRole('link', { name: '参加用 QR', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`#/e/${id}/share$`));
  await expect(footer(page).getByRole('link', { name: '参加用 QR', exact: true })).toHaveAttribute('aria-current', 'page');
  await footer(page).getByRole('link', { name: '幹事', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`#/e/${id}/admin$`));
  await expect(page.getByRole('heading', { name: 'メンバー（6 人）' })).toBeVisible();
});

test('トップと見つからない画面にはフッターのリンクが無く、見つからないイベントにはある', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.locator('main h1, main h2').first()).toBeVisible();
  await expect(footer(page).getByRole('link')).toHaveCount(0);
  await page.goto('/#/nowhere');
  await expect(page.getByRole('heading', { name: 'ページが見つかりません' })).toBeVisible();
  await expect(footer(page).getByRole('link')).toHaveCount(0);
  await page.goto('/#/e/no-such-event');
  await expect(page.getByText('イベントが見つかりません。')).toBeVisible();
  await expect(footer(page).getByRole('link', { name: '幹事', exact: true })).toBeVisible();
  await expect(footer(page).getByRole('link', { name: '参加用 QR', exact: true })).toBeVisible();
});

// US1: 上部の高さ（FR-601・FR-606・FR-609、SC-601）
test('上部のナビゲーションは 2 つで 1 行、ゲームの切り替えは番号だけで 1 行、ページは横にずれない', async ({ page }) => {
  const id = await seed();
  for (const [name, url] of PAGES) {
    await page.goto(url(id));
    await ready(page);
    const links = topNav(page).getByRole('link');
    await expect(links, name).toHaveText(['スコアを見る', '入力する']);
    const tops = await links.evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${name} の上部のナビゲーションが 1 行`).toBe(1);
    if (name === 'admin' || name === 'share') {
      for (const l of await links.all()) await expect(l, name).not.toHaveAttribute('aria-current', /.*/);
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sw, `${name} のページが横にずれない`).toBeLessThanOrEqual(0);
  }
  await page.goto(`/#/e/${id}`);
  await ready(page);
  const tabs = page.getByRole('group', { name: 'ゲーム', exact: true }).getByRole('button');
  await expect(tabs).toHaveCount(4);
  for (let g = 1; g <= 4; g++) {
    await expect(page.getByRole('button', { name: `ゲーム ${g}`, exact: true })).toHaveText(String(g));
  }
  const tops = await tabs.evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().top)));
  expect(new Set(tops).size, 'ゲームの切り替えが 1 行').toBe(1);
});

// US3: 入力パッドとフッター（FR-603・FR-605、SC-603）
test('入力画面で、パッドとフッターが重ならず、最後まで行くとフッターはパッドの下に出る', async ({ page }) => {
  const id = await seed();
  await page.goto(`/#/e/${id}/input/l1`);
  await ready(page);
  await expect(page.locator('[data-testid="pad-head"]')).toBeVisible();
  const box = (sel) => page.locator(sel).evaluate((n) => { const r = n.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
  const overlap = (a, b) => a.top < b.bottom && b.top < a.bottom;

  await page.evaluate(() => window.scrollTo(0, 0));
  const vh = await page.evaluate(() => window.innerHeight);
  let pad = await box('.pad');
  let foot = await box('#footer');
  expect(pad.top, 'パッドが画面の中に見える').toBeLessThan(vh);
  expect(overlap(pad, foot), '最上部でパッドとフッターが重ならない').toBe(false);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(100);
  pad = await box('.pad');
  foot = await box('#footer');
  expect(foot.top, 'フッターはパッドの下').toBeGreaterThanOrEqual(pad.bottom - 0.5);
  const link = await box('#footer a >> nth=0');
  const keys = await page.locator('.keys button').evaluateAll((ns) => ns.map((n) => { const r = n.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  for (const k of keys) expect(overlap(k, link), 'キーとフッターのリンクが重ならない').toBe(false);
  // 通知の位置は変えない（R603）
  expect(await page.locator('#toasts').evaluate((n) => getComputedStyle(n).bottom)).toBe('0px');
});

// US4: 番号だけのボタンの読み上げ（FR-607）
test('ゲームの切り替えは、4 つの使う所で「ゲーム n」と読まれ、選んでいるボタンだけ押された状態', async ({ page }) => {
  const id = await seed();
  const groups = [
    [`/#/e/${id}`, (p) => p.locator('main')],
    [`/#/e/${id}/input/l1`, (p) => p.locator('main')],
    [`/#/e/${id}/admin`, (p) => p.locator('section').filter({ has: p.getByRole('heading', { name: 'ゲームごとの割り当て' }) })],
    [`/#/e/${id}/admin`, (p) => p.locator('section').filter({ has: p.getByRole('heading', { name: '投球の修正' }) })],
  ];
  for (const [url, scope] of groups) {
    await page.goto(url);
    await ready(page);
    const group = scope(page).getByRole('group', { name: 'ゲーム', exact: true });
    for (let g = 1; g <= 4; g++) await expect(group.getByRole('button', { name: `ゲーム ${g}`, exact: true }), url).toBeVisible();
    await expect(group.getByRole('button', { name: 'ゲーム:' })).toHaveCount(0);
    const pressed = group.locator('button[aria-pressed="true"]');
    await expect(pressed, url).toHaveCount(1);
    const from = Number(await pressed.textContent());
    const to = from === 1 ? 2 : 1;
    await group.getByRole('button', { name: `ゲーム ${to}`, exact: true }).click();
    await expect(group.getByRole('button', { name: `ゲーム ${to}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(group.getByRole('button', { name: `ゲーム ${from}`, exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(pressed).toHaveCount(1);
  }
});

// US2: 閉じるまで残る通知があっても、フッターのリンクを押せる（FR-604b、R609）
test('「保存しました」の通知が出たままでも、最後までスクロールすればフッターのリンクを押せる。著作権の表示がある', async ({ page }) => {
  const id = await seed();
  await page.goto(`/#/e/${id}/admin`);
  await ready(page);
  await page.getByRole('button', { name: 'イベントを保存' }).click();
  await expect(page.locator('#toasts .toast')).toContainText('保存しました');
  await expect(footer(page)).toContainText('© 2026 rou');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const toast = await page.locator('#toasts .toast').boundingBox();
  const link = await footer(page).getByRole('link', { name: '参加用 QR', exact: true }).boundingBox();
  expect(link.y + link.height, 'リンクは通知より上').toBeLessThanOrEqual(toast.y + 0.5);
  // 通知を閉じずに押せる（ほかの要素に隠れていればクリックは失敗する）
  await footer(page).getByRole('link', { name: '参加用 QR', exact: true }).click({ timeout: 5000 });
  await expect(page).toHaveURL(new RegExp(`#/e/${id}/share$`));
});

// US2: 複数行・複数件の通知でも、フッターのリンクが隠れない（FR-604b、R609。PR #15 のレビュー）
test('通知が複数行・複数件になっても、最後までスクロールすればフッターのリンクは通知より上に出る', async ({ page }) => {
  const id = await seed();
  await page.goto(`/#/e/${id}/admin`);
  await ready(page);
  await page.getByRole('button', { name: 'イベントを保存' }).click();
  await expect(page.locator('#toasts .toast')).toContainText('保存しました');
  // 長い文の通知を 2 件足して、通知の高さを増やす（通知の決まった見た目のまま）
  await page.evaluate(() => {
    const host = document.getElementById('toasts');
    const base = host.querySelector('.toast');
    for (let i = 0; i < 2; i++) {
      const t = base.cloneNode(true);
      t.querySelector('.toast-msg').textContent = 'ℹ ほかの端末の入力で置き換わりました。山田 健 さんのゲーム 2 の 5 フレーム目です。';
      t.setAttribute('data-key', `extra-${i}`);
      host.append(t);
    }
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(100);
  const top = await page.locator('#toasts .toast').evaluateAll((ns) => Math.min(...ns.map((n) => n.getBoundingClientRect().top)));
  const link = await footer(page).getByRole('link', { name: '参加用 QR', exact: true }).boundingBox();
  expect(link.y + link.height, 'リンクはいちばん上の通知より上').toBeLessThanOrEqual(top + 0.5);
  await footer(page).getByRole('link', { name: '参加用 QR', exact: true }).click({ timeout: 5000 });
  await expect(page).toHaveURL(new RegExp(`#/e/${id}/share$`));
});
