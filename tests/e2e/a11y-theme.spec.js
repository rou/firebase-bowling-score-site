// 憲章 I・VIII、FR-034: タップ領域 44×44px 以上、本文 16px 以上、コントラスト比 4.5:1 以上（ライトとダーク）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

async function seed() {
  return seedEvent({
    lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }],
    players: [
      { id: 'p1', name: '山田 健', family: '山田家', lane: 'l1', handicap: 0, order: 0 },
      { id: 'p2', name: '佐藤 誠', family: '佐藤家', lane: 'l1', handicap: 10, order: 1 },
      { id: 'p3', name: '鈴木 はな', family: '鈴木家', lane: 'l2', handicap: 20, order: 0 },
    ],
    scores: [
      { playerId: 'p1', game: 1, rolls: [10, 7, 3, 9, 0] },
      { playerId: 'p2', game: 1, rolls: [0, 10, 5] },
      { playerId: 'p3', game: 1, rolls: [] },
    ],
  });
}

/** ページの中を調べて、決まりに合わないものを返す */
function audit() {
  const problems = [];
  const visible = (n) => {
    const r = n.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    if (n.closest('.visually-hidden, [hidden]')) return false;
    const st = getComputedStyle(n);
    return st.visibility !== 'hidden' && st.display !== 'none';
  };
  const describe = (n) => `${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ''}${n.className ? `.${String(n.className).split(' ').join('.')}` : ''} "${(n.textContent || n.getAttribute('aria-label') || '').trim().slice(0, 20)}"`;

  // タップ領域（フッターのリンクは .btn ではないので、別に挙げる。007 の R607）
  for (const n of document.querySelectorAll('button, input, select, a.btn, footer a, [role="button"]')) {
    if (!visible(n)) continue;
    const r = n.getBoundingClientRect();
    if (r.width < 44 - 0.5 || r.height < 44 - 0.5) problems.push(`tap ${Math.round(r.width)}x${Math.round(r.height)} ${describe(n)}`);
  }

  // 文字の大きさとコントラスト（文字を直接持つ要素）
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (n) => {
    for (let x = n; x; x = x.parentElement) {
      const c = parse(getComputedStyle(x).backgroundColor);
      if (c && c.a > 0.5) return c;
    }
    return parse(getComputedStyle(document.body).backgroundColor);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue;
    const n = t.parentElement;
    if (!n || seen.has(n) || !visible(n)) continue;
    seen.add(n);
    if (n.closest('svg, option, script, style')) continue;
    const st = getComputedStyle(n);
    const size = parseFloat(st.fontSize);
    // ボタンの中などの補助の文字（data-aux-text）は 12px 以上でよい（憲章 2.2.0 の I。010）
    const min = n.closest('[data-aux-text]') ? 12 : 16;
    if (size < min - 0.01) problems.push(`font ${size}px ${describe(n)}`);
    if (n.closest(':disabled, [disabled]')) continue; // 無効なボタンの文字はコントラストの対象外（WCAG）
    const fg = parse(st.color);
    const bg = bgOf(n);
    if (!fg || !bg) continue;
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 4.5) problems.push(`contrast ${ratio.toFixed(2)} ${describe(n)}`);
  }
  return problems;
}

const PAGES = [
  ['トップ', () => '/#/'],
  ['閲覧', (id) => `/#/e/${id}`],
  ['入力', (id) => `/#/e/${id}/input/l1`],
  ['幹事', (id) => `/#/e/${id}/admin`],
  ['参加', (id) => `/#/e/${id}/share`],
];

for (const scheme of ['light', 'dark']) {
  test(`全画面のタップ領域・文字の大きさ・コントラスト（${scheme}）`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const eventId = await seed();
    const all = [];
    for (const [name, url] of PAGES) {
      await page.goto(url(eventId));
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      if (name !== 'トップ') await expect(page.locator('main h1')).toHaveText('テストのイベント');
      if (name === '閲覧' || name === '入力') await expect(page.locator('[data-total="p1"]')).toBeVisible();
      if (name === '幹事') await expect(page.getByRole('heading', { name: 'メンバー（3 人）' })).toBeVisible();
      const problems = await page.evaluate(audit);
      all.push(...problems.map((p) => `[${name}] ${p}`));
    }
    expect(all).toEqual([]);
  });
}
