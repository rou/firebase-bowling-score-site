// 012（Issue #21）: 送信が成功してからサーバーの値が届くまでの隙間に次の入力が入っても、投球を取りこぼさない（FR-1113、research.md の R1107）。
// 開発サーバーでは /src/data/session.js をページから import() でき、アプリと同じ送信待ちリストに受け手を付けられる。
// 受け手は、書けたときの通知の中で同期に呼ばれるので、毎回、隙間の中でキーを送れる。
import { test, expect } from '@playwright/test';
import { clearAll, seedEvent, readScore, threePlayersOneLane } from './fixtures.js';

test.beforeEach(async () => { await clearAll(); });

const head = (page) => page.locator('[data-testid="pad-head"]');
const current = (page) => page.locator('[data-testid="pad-head"] b');

/** docId の値が書けた瞬間（書けたときの通知の中）に、キーを 1 回送るよう仕掛ける */
async function keyOnWrite(page, eventId, docId, key) {
  await page.evaluate(async ({ eventId, docId, key }) => {
    const { getSession } = await import('/src/data/session.js');
    const { outbox } = getSession(eventId);
    const before = JSON.stringify(outbox.lastWritten(docId));
    window.__keyOnWrite = { fired: false };
    const off = outbox.subscribe(() => {
      if (window.__keyOnWrite.fired || JSON.stringify(outbox.lastWritten(docId)) === before) return;
      window.__keyOnWrite.fired = true;
      off();
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    });
  }, { eventId, docId, key });
}

test('「7」が書けた瞬間に「2」を押しても、7 と 2 の両方が残る', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  await keyOnWrite(page, eventId, 'p1_1', '2');
  await page.keyboard.press('7');
  await expect.poll(() => page.evaluate(() => window.__keyOnWrite.fired)).toBe(true);
  await expect(current(page)).toHaveText('佐藤 誠');
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([7, 2]);
});

test('10 フレーム目で「5」が書けた瞬間に「/」を押しても、スペアになり 3 投目に進む', async ({ page }) => {
  const players = [{ id: 'p1', name: '山田 健', family: '山田家', lane: 'l1', handicap: 0, order: 0 }];
  const ones = Array(18).fill(1);
  const eventId = await seedEvent({ players, scores: [{ playerId: 'p1', game: 1, rolls: ones }] });
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(head(page)).toContainText('10 フレーム 1 投目・残り 10 本');
  await keyOnWrite(page, eventId, 'p1_1', '/');
  await page.keyboard.press('5');
  await expect.poll(() => page.evaluate(() => window.__keyOnWrite.fired)).toBe(true);
  await expect(head(page)).toContainText('10 フレーム 3 投目・残り 10 本');
  await expect.poll(async () => (await readScore(eventId, 'p1_1'))?.rolls).toEqual([...ones, 5, 5]);
});

test('続けて入力する間、表示の投球が前の状態に戻らない（SC-1103）', async ({ page }) => {
  const eventId = await seedEvent(threePlayersOneLane());
  await page.goto(`/#/e/${eventId}/input/l1`);
  await expect(current(page)).toHaveText('山田 健');
  // 送信待ちリストと store が変わるたびに、表示に使う rolls の長さを見て、短くなった回数を数える
  await page.evaluate(async (eventId) => {
    const { getSession } = await import('/src/data/session.js');
    const { store, outbox } = getSession(eventId);
    const max = new Map();
    window.__regressions = [];
    const check = () => {
      for (const id of ['p1_1', 'p2_1', 'p3_1']) {
        const n = store.rollsOf(id).length;
        if (n < (max.get(id) ?? 0)) window.__regressions.push({ id, n, max: max.get(id) });
        max.set(id, Math.max(max.get(id) ?? 0, n));
      }
    };
    outbox.subscribe(check);
    store.subscribe(check);
  }, eventId);
  // 1 投ずつ、サーバーに書けるのを待ちながら 8 投（山田 健 7 2、佐藤 誠 5 /、山田 さき - -、山田 健 3 4）
  const keys = ['7', '2', '5', '/', '-', '-', '3', '4'];
  const expected = { p1_1: [7, 2, 3, 4], p2_1: [5, 5], p3_1: [0, 0] };
  for (const k of keys) {
    await page.keyboard.press(k);
    await expect.poll(() => page.evaluate(async (eventId) => {
      const { getSession } = await import('/src/data/session.js');
      return getSession(eventId).outbox.pending().length;
    }, eventId)).toBe(0);
  }
  for (const [id, rolls] of Object.entries(expected)) {
    await expect.poll(async () => (await readScore(eventId, id))?.rolls).toEqual(rolls);
  }
  expect(await page.evaluate(() => window.__regressions)).toEqual([]);
  // サーバーからこの書き込みの版が届くと、30 秒を待たずに、つなぎの表示が終わる（版で見分けられる。FR-1103・R1105）
  await expect.poll(() => page.evaluate(async (eventId) => {
    const { getSession } = await import('/src/data/session.js');
    const { outbox } = getSession(eventId);
    return ['p1_1', 'p2_1', 'p3_1'].map((id) => outbox.displayFor(id));
  }, eventId)).toEqual([null, null, null]);
});
