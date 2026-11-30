// 010: ストライク・スペアの絵と名前（spec の US1〜US4、FR-902〜FR-911・FR-914、data-model.md の 1〜3、contracts/mark-icons.md）
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const big = (page) => page.locator('.keys button.big');
const digit = (page, v) => page.locator(`.keys button[data-pins="${v}"]:not(.big)`);
const marksOf = (loc) => loc.evaluateAll((ns) => ns.map((n) => n.dataset.mark));

async function expectBig(page, { mark, icon, label, aria }) {
  await expect(big(page)).toHaveAttribute('data-mark', mark);
  await expect(big(page).locator(`.mark-icon[data-icon="${icon}"]`)).toHaveCount(1);
  await expect(big(page).locator('.big-label')).toHaveText(label);
  await expect(big(page)).toHaveAttribute('aria-label', aria);
}

const onePlayer = (rolls, extra = {}) => ({
  players: [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' }],
  scores: [{ playerId: 'p1', game: 1, rolls }],
  ...extra,
});

// 1 フレーム目 X、2 フレーム目 5 /、3 フレーム目 - 3、10 フレーム目 X X X
const mixedRolls = [10, 5, 5, 0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 10, 10, 10];

test.describe('入力パッドのまとめたボタン（US1・US3）', () => {
  test('1 投目はストライク、2 投目はスペア、10 フレーム目でピンが戻るとストライク', async ({ page }) => {
    const eventId = await seedEvent(onePlayer([]));
    await page.goto(`/#/e/${eventId}/input/l1`);
    await expectBig(page, { mark: 'X', icon: 'strike', label: 'ストライク', aria: 'ストライク（10 本）' });

    await digit(page, 7).click();
    await expectBig(page, { mark: '/', icon: 'spare', label: 'スペア', aria: 'スペア（3 本）' });
    await big(page).click(); // スペアは残りの本数（3 本）
    await expect(page.locator('tr[data-player="p1"] td[data-frame="0"] .cum')).toHaveText('');
    await expect.poll(() => marksOf(page.locator('tr[data-player="p1"] td[data-frame="0"] .mk'))).toEqual(['7', '/']);

    // 2〜9 フレーム目を 1 本ずつで進め、10 フレーム目をストライクにする
    for (let i = 0; i < 16; i++) await digit(page, 1).click();
    await big(page).click();
    await expect(page.getByTestId('pad-head')).toContainText('10 フレーム 2 投目・残り 10 本');
    await expectBig(page, { mark: 'X', icon: 'strike', label: 'ストライク', aria: 'ストライク（10 本）' });
  });

  test('全員が投げ終わったゲームでは、押せないストライクの形になる', async ({ page }) => {
    const eventId = await seedEvent(onePlayer(Array(12).fill(10)));
    await page.goto(`/#/e/${eventId}/input/l1`);
    await expect(page.locator('[data-total="p1"]')).toHaveText('300');
    await expect(big(page)).toBeDisabled();
    await expectBig(page, { mark: 'X', icon: 'strike', label: 'ストライク', aria: 'ストライク（10 本）' });
  });

  test('編集期間が終わったイベントでは、押せないストライクの形になる', async ({ page }) => {
    const eventId = await seedEvent(onePlayer([7], { expired: true }));
    await page.goto(`/#/e/${eventId}/input/l1`);
    await expect(page.locator('[data-total="p1"]')).toBeVisible();
    await expect(big(page)).toBeDisabled();
    await expectBig(page, { mark: 'X', icon: 'strike', label: 'ストライク', aria: 'ストライク（10 本）' });
  });
});

test.describe('スコア表のマスと凡例（US2）', () => {
  test('ストライクとスペアのマスは絵、- と数字は文字。読み上げは名前', async ({ page }) => {
    const eventId = await seedEvent(onePlayer(mixedRolls));
    await page.goto(`/#/e/${eventId}`);
    const row = page.locator('tr[data-player="p1"]');
    const cell = (k) => row.locator(`td[data-frame="${k}"]`);

    await expect.poll(() => marksOf(cell(0).locator('.mk'))).toEqual(['', 'X']);
    await expect(cell(0).locator('.mk[data-mark="X"] .mark-icon[data-icon="strike"]')).toHaveCount(1);
    await expect(cell(0).locator('.mk[data-mark="X"]')).toHaveText('');
    await expect.poll(() => marksOf(cell(1).locator('.mk'))).toEqual(['5', '/']);
    await expect(cell(1).locator('.mk[data-mark="/"] .mark-icon[data-icon="spare"]')).toHaveCount(1);
    await expect(cell(1).locator('.mk[data-mark="5"]')).toHaveText('5');
    await expect.poll(() => marksOf(cell(2).locator('.mk'))).toEqual(['-', '3']);
    await expect(cell(2).locator('.mk[data-mark="-"]')).toHaveText('-');
    await expect(cell(2).locator('.mark-icon')).toHaveCount(0);
    await expect.poll(() => marksOf(cell(9).locator('.mk'))).toEqual(['X', 'X', 'X']);
    await expect(cell(9).locator('.mark-icon[data-icon="strike"]')).toHaveCount(3);

    // 文字の X・/ は表に無い
    const texts = await row.locator('.mk').allTextContents();
    expect(texts.filter((t) => t === 'X' || t === '/')).toEqual([]);

    // 読み上げは名前（FR-908）
    await expect(cell(0)).toHaveAttribute('aria-label', /^1 フレーム: ストライク、累計 \d+$/);
    await expect(cell(1)).toHaveAttribute('aria-label', /^2 フレーム: 5 スペア、累計 \d+$/);
    await expect(cell(2)).toHaveAttribute('aria-label', /^3 フレーム: - 3、累計 \d+$/);
  });

  test('凡例は、閲覧ではレーンが 2 つでも画面に 1 つ、入力では表のすぐ下に 1 つ', async ({ page }) => {
    const eventId = await seedEvent({
      lanes: [{ id: 'l1', name: '1' }, { id: 'l2', name: '2' }],
      players: [
        { id: 'p1', name: '山田 健', family: '山田家', lane: 'l1' },
        { id: 'p2', name: '佐藤 誠', family: '佐藤家', lane: 'l2' },
      ],
      scores: [{ playerId: 'p1', game: 1, rolls: [10] }, { playerId: 'p2', game: 1, rolls: [5, 5] }],
    });
    await page.goto(`/#/e/${eventId}`);
    await expect(page.locator('.sheet-scroll')).toHaveCount(2);
    const legend = page.getByTestId('mark-legend');
    await expect(legend).toHaveCount(1);
    await expect(legend).toContainText('ストライク');
    await expect(legend).toContainText('スペア');
    await expect(legend).toContainText('0 本');
    await expect(legend.locator('.mark-icon[data-icon="strike"]')).toHaveCount(1);
    await expect(legend.locator('.mark-icon[data-icon="spare"]')).toHaveCount(1);
    // 表の並びのあと
    const after = await page.evaluate(() => {
      const sheets = [...document.querySelectorAll('.sheet-scroll')];
      const lg = document.querySelector('[data-testid="mark-legend"]');
      return sheets.every((s) => s.compareDocumentPosition(lg) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(after).toBe(true);

    await page.goto(`/#/e/${eventId}/input/l1`);
    await expect(page.locator('[data-total="p1"]')).toBeVisible();
    await expect(page.getByTestId('mark-legend')).toHaveCount(1);
    const order = await page.evaluate(() => {
      const sheet = document.querySelector('.sheet-scroll');
      const lg = document.querySelector('[data-testid="mark-legend"]');
      const pad = document.querySelector('.pad');
      return Boolean(sheet.compareDocumentPosition(lg) & Node.DOCUMENT_POSITION_FOLLOWING)
        && Boolean(lg.compareDocumentPosition(pad) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
  });

  test('表が無いときと幹事の修正の画面には凡例が無い。修正の画面のマスも絵', async ({ page }) => {
    const eventId = await seedEvent(onePlayer([10, 5, 5], { gameCount: 2 }));
    await page.goto(`/#/e/${eventId}?game=2`);
    await expect(page.getByTestId('not-started')).toBeVisible();
    await expect(page.getByTestId('mark-legend')).toHaveCount(0);

    await page.goto(`/#/e/${eventId}/admin`);
    const fix = page.locator('section').filter({ has: page.getByRole('heading', { name: '投球の修正', exact: true }) });
    await expect(fix.locator('[data-total="p1"]')).toBeVisible();
    await expect(fix.locator('td[data-frame="0"] .mark-icon[data-icon="strike"]')).toHaveCount(1);
    await expect(fix.locator('td[data-frame="1"] .mark-icon[data-icon="spare"]')).toHaveCount(1);
    await expect(page.getByTestId('mark-legend')).toHaveCount(0);
  });
});

/** 箱が外の箱の中にあるか（1px の誤差を認める） */
const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;

test.describe('収まりとテーマ（US4）', () => {
  test('ボタンの絵と名前、マスの絵、凡例が枠に収まり、ページは横にずれない', async ({ page }) => {
    for (const rolls of [[], [7]]) {
      await clearAll();
      const id = await seedEvent(onePlayer(rolls));
      await page.goto(`/#/e/${id}/input/l1`);
      await expect(big(page)).toBeEnabled();
      const btn = await big(page).boundingBox();
      const icon = await big(page).locator('.mark-icon').boundingBox();
      const label = big(page).locator('.big-label');
      const lb = await label.boundingBox();
      expect(btn.height).toBeGreaterThanOrEqual(44);
      expect(inside(icon, btn)).toBe(true);
      expect(inside(lb, btn)).toBe(true);
      const fs = await label.evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
      expect(fs).toBeGreaterThanOrEqual(12);
      expect(lb.height).toBeLessThan(fs * 1.5); // 1 行
      const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
    }

    await clearAll();
    const id = await seedEvent(onePlayer(mixedRolls));
    await page.goto(`/#/e/${id}`);
    const scroller = page.locator('.sheet-scroll').first();
    await scroller.evaluate((n) => { n.scrollLeft = n.scrollWidth; });
    for (const mk of await page.locator('tr[data-player="p1"] .mk:has(.mark-icon)').all()) {
      const box = await mk.boundingBox();
      const ib = await mk.locator('.mark-icon').boundingBox();
      expect(inside(ib, box)).toBe(true);
    }
    // マスの幅は変えない（10 フレーム目は 74px 以上のまま。FR-913）
    const f10w = await page.locator('tr[data-player="p1"] td[data-frame="9"]').evaluate((n) => n.getBoundingClientRect().width);
    expect(f10w).toBeGreaterThanOrEqual(74 - 1);
    const legend = await page.getByTestId('mark-legend').boundingBox();
    const vw = page.viewportSize().width;
    expect(legend.x).toBeGreaterThanOrEqual(0);
    expect(legend.x + legend.width).toBeLessThanOrEqual(vw + 1);
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw).toBeLessThanOrEqual(cw);
  });

  for (const scheme of ['light', 'dark']) {
    test(`絵の塗りと背景の対比が 3:1 以上（${scheme}）`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const eventId = await seedEvent(onePlayer(mixedRolls.slice(0, 4)));
      const ratios = async () => page.evaluate(() => {
        const parse = (c) => {
          const m = c && c.match(/rgba?\(([^)]+)\)/);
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
        return [...document.querySelectorAll('.mark-icon')]
          .filter((n) => !n.closest(':disabled'))
          .map((n) => {
            const fg = parse(getComputedStyle(n).fill) ?? parse(getComputedStyle(n).color);
            const [a, b] = [lum(fg), lum(bgOf(n))].sort((x, y) => y - x);
            return { where: n.closest('button, td, p')?.className ?? '', ratio: (a + 0.05) / (b + 0.05) };
          });
      });
      // 入力画面: ボタン、入力中の行（選ばれた行の背景）のマス、凡例
      await page.goto(`/#/e/${eventId}/input/l1`);
      await expect(big(page)).toBeEnabled();
      const inputRatios = await ratios();
      expect(inputRatios.length).toBeGreaterThanOrEqual(4);
      // 閲覧画面: マスと凡例
      await page.goto(`/#/e/${eventId}`);
      await expect(page.getByTestId('mark-legend')).toBeVisible();
      const viewRatios = await ratios();
      const low = [...inputRatios, ...viewRatios].filter((r) => r.ratio < 3);
      expect(low).toEqual([]);
    });
  }
});

// 011: ストライクの絵を記録用紙の形（左右の 2 つの三角）にし、印を文字の色で出す
// （011 の spec の US1・US2、FR-1001〜FR-1004a・FR-1009、data-model.md の 1・2、research.md の R1004）

/** 画面のすべての絵について、data-model.md の 1 の点が塗りの中か外かを返す */
const fillProbe = (page, scope) => page.evaluate((sel) => {
  const pts = {
    strike: { in: [[5, 12], [19, 12]], out: [[12, 5], [12, 19]] },
    spare: { in: [[19, 19]], out: [[5, 5]] },
  };
  return [...document.querySelectorAll(`${sel} svg.mark-icon`)].map((svg) => {
    const kind = svg.dataset.icon;
    const paths = [...svg.querySelectorAll('path')];
    const hit = ([x, y]) => paths.some((p) => p.isPointInFill(new DOMPoint(x, y)));
    return { kind, in: pts[kind].in.map(hit), out: pts[kind].out.map(hit) };
  });
}, scope);

const expectShapes = (probes, kinds) => {
  expect(probes.map((p) => p.kind).sort()).toEqual([...kinds].sort());
  for (const p of probes) {
    expect(p.in.every(Boolean), `${p.kind} の塗りの中の点`).toBe(true);
    expect(p.out.some(Boolean), `${p.kind} の塗りの外の点`).toBe(false);
  }
};

/** 種類ごとに、塗りの中の点がすべて中で、外の点がすべて外か */
const shapeVerdict = async (page, scope) => (await fillProbe(page, scope))
  .map((p) => ({ kind: p.kind, ok: p.in.every(Boolean) && !p.out.some(Boolean) }));

test.describe('ストライクの形（011 の US1）', () => {
  test('スコア表・修正の画面・兼ねたボタン・凡例のストライクは左右の三角、スペアは右下の三角', async ({ page }) => {
    const eventId = await seedEvent(onePlayer([10, 5, 5]));
    // 閲覧: マス（ストライク・スペア）と凡例
    await page.goto(`/#/e/${eventId}`);
    await expect(page.getByTestId('mark-legend')).toBeVisible();
    expectShapes(await fillProbe(page, '.sheet'), ['strike', 'spare']);
    expectShapes(await fillProbe(page, '[data-testid="mark-legend"]'), ['strike', 'spare']);

    // 幹事の修正の画面のマス
    await page.goto(`/#/e/${eventId}/admin`);
    await expect(page.locator('[data-total="p1"]').first()).toBeVisible();
    expectShapes(await fillProbe(page, '.sheet'), ['strike', 'spare']);

    // 入力パッドの兼ねたボタン（1 投目はストライク、2 投目はスペア）
    await clearAll();
    const id2 = await seedEvent(onePlayer([]));
    await page.goto(`/#/e/${id2}/input/l1`);
    await expect(big(page)).toBeEnabled();
    await expect.poll(() => shapeVerdict(page, '.keys')).toEqual([{ kind: 'strike', ok: true }]);
    await digit(page, 7).click();
    await expectBig(page, { mark: '/', icon: 'spare', label: 'スペア', aria: 'スペア（3 本）' });
    // 押した直後は描き直しが続くことがあるので、種類と形をまとめて、落ち着くまで待って確かめる
    await expect.poll(() => shapeVerdict(page, '.keys')).toEqual([{ kind: 'spare', ok: true }]);
  });
});

/** 色を比べられる形にする（rgb(…) の文字のまま比べる） */
const colorsOf = (page) => page.evaluate(() => {
  const cs = (n) => getComputedStyle(n);
  const sheetMarks = [...document.querySelectorAll('.sheet')].flatMap((sheet) => {
    const digitMk = sheet.querySelector('.mk[data-mark="5"]');
    return [...sheet.querySelectorAll('.mk .mark-icon')].map((icon) => ({
      where: 'sheet', fill: cs(icon).fill, text: digitMk ? cs(digitMk).color : null,
    }));
  });
  const legend = document.querySelector('[data-testid="mark-legend"]');
  const legendMarks = legend ? [
    ...[...legend.querySelectorAll('.mark-icon')].map((n) => ({ where: 'legend-icon', fill: cs(n).fill, text: cs(legend).color })),
    ...[...legend.querySelectorAll('.mark-legend-dash')].map((n) => ({ where: 'legend-dash', fill: cs(n).color, text: cs(legend).color })),
  ] : [];
  return [...sheetMarks, ...legendMarks];
});

// 2 つのボタンの見た目を、1 回の呼び出しで同時に読む。locator ごとに読むと、その間に監視の更新で入力画面が
// 描き直されたとき、外された古いボタンを読んで値が空になる（012 の T012 で 1080 回中 1 回）
const buttonLooks = (page, a, b) => page.evaluate((sels) => sels.map((sel) => {
  const s = getComputedStyle(document.querySelector(sel));
  return { bg: s.backgroundColor, border: s.borderTopColor, color: s.color, opacity: s.opacity };
}), [a, b]);
const expectSameLook = async (page, a, b) => {
  const [x, y] = await buttonLooks(page, a, b);
  expect(x).toEqual(y);
};

test.describe('印の色（011 の US2）', () => {
  for (const scheme of ['light', 'dark']) {
    test(`マスと凡例の印は文字の色、兼ねたボタンは 0〜9 と同じ見た目（${scheme}）`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const eventId = await seedEvent(onePlayer([10, 5, 5, 5, 3]));
      for (const path of [`/#/e/${eventId}`, `/#/e/${eventId}/input/l1`, `/#/e/${eventId}/admin`]) {
        await page.goto(path);
        await expect(page.locator('[data-total="p1"]').first()).toBeVisible();
        const marks = await colorsOf(page);
        expect(marks.filter((m) => m.where === 'sheet').length, path).toBeGreaterThanOrEqual(2);
        for (const m of marks) expect(m.fill, `${path} ${m.where}`).toBe(m.text);
      }

      // 押せるとき: 兼ねたボタンは押せる数字のボタンと同じ見た目
      await page.goto(`/#/e/${eventId}/input/l1`);
      await expect(big(page)).toBeEnabled();
      await expect(digit(page, 1)).toBeEnabled();
      await expectSameLook(page, '.keys button.big', '.keys button[data-pins="1"]:not(.big)');

      // 押せないとき: 押せない数字のボタンと同じ見た目
      await clearAll();
      const done = await seedEvent(onePlayer(Array(12).fill(10)));
      await page.goto(`/#/e/${done}/input/l1`);
      await expect(big(page)).toBeDisabled();
      await expect(digit(page, 1)).toBeDisabled();
      await expectSameLook(page, '.keys button.big', '.keys button[data-pins="1"]:not(.big)');
    });
  }
});
