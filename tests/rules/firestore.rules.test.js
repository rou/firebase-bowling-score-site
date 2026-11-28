// セキュリティルールのテスト（憲章 VII）。
// contracts/firestore-rules.md の表の行ごとに、許可と拒否の両方を確かめる。
import { readFileSync } from 'node:fs';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, collectionGroup,
  serverTimestamp, Timestamp, writeBatch,
} from 'firebase/firestore';

const DAY = 24 * 60 * 60 * 1000;
let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-bowling-rules',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8280,
    },
  });
});
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const alice = () => env.authenticatedContext('alice').firestore();
const anon = () => env.unauthenticatedContext().firestore();

function eventData(over = {}) {
  return {
    name: '冬のボウリング大会',
    date: '2026-12-20',
    gameCount: 3,
    lanes: [{ id: 'l1', name: '1' }],
    createdAt: serverTimestamp(),
    writableUntil: Timestamp.fromMillis(Date.now() + 2 * DAY),
    ...over,
  };
}
function playerData(over = {}) {
  return { name: '山田 健', family: '山田家', lane: 'l1', handicap: 0, order: 0, ...over };
}
function scoreData(over = {}) {
  return {
    playerId: 'p1', game: 1, rolls: [10, 7, 3], lane: 'l1', order: 0, handicap: 10,
    updatedAt: serverTimestamp(), updatedBy: 'alice', ...over,
  };
}

/** ルールを無視してデータを入れる */
async function seed({ eventId = 'e1', expired = false, gameCount = 3, players = ['p1'], scores = [] } = {}) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'events', eventId), {
      ...eventData({ gameCount }),
      createdAt: Timestamp.fromMillis(Date.now() - 10 * DAY),
      writableUntil: Timestamp.fromMillis(Date.now() + (expired ? -DAY : 2 * DAY)),
    });
    for (const p of players) await setDoc(doc(db, 'events', eventId, 'players', p), playerData());
    for (const s of scores) {
      await setDoc(doc(db, 'events', eventId, 'scores', `${s.playerId}_${s.game}`), {
        ...scoreData(s), updatedAt: Timestamp.now(),
      });
    }
  });
}

describe('events', () => {
  it('誰でも get できる（未サインインでも）', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(anon(), 'events', 'e1')));
  });
  it('一覧の取得は拒否', async () => {
    await seed();
    await assertFails(getDocs(collection(alice(), 'events')));
  });
  it('サインイン済みなら作れる', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'events', 'e2'), eventData()));
  });
  it('未サインインでは作れない', async () => {
    await assertFails(setDoc(doc(anon(), 'events', 'e2'), eventData()));
  });
  it('余分なフィールドは拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ admin: true })));
  });
  it('必要なフィールドが欠けると拒否', async () => {
    const d = eventData(); delete d.lanes;
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), d));
  });
  it('writableUntil が 401 日後なら拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'),
      eventData({ writableUntil: Timestamp.fromMillis(Date.now() + 401 * DAY) })));
  });
  it('writableUntil が過去なら拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'),
      eventData({ writableUntil: Timestamp.fromMillis(Date.now() - DAY) })));
  });
  it.each([0, 11, 1.5])('gameCount が %s なら拒否', async (gameCount) => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ gameCount })));
  });
  it('名前が空・41 文字なら拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ name: '' })));
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ name: 'あ'.repeat(41) })));
  });
  it('日付の形式が違えば拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ date: '2026/12/20' })));
  });
  it('createdAt がサーバーの時刻でなければ拒否', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'e2'), eventData({ createdAt: Timestamp.now() })));
  });
  it('期限内なら更新できる', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(alice(), 'events', 'e1'), { name: '新しい名前', gameCount: 4 }));
  });
  it('期限後の更新は拒否', async () => {
    await seed({ expired: true });
    await assertFails(updateDoc(doc(alice(), 'events', 'e1'), { name: '新しい名前' }));
  });
  it('writableUntil の延長は拒否', async () => {
    await seed();
    await assertFails(updateDoc(doc(alice(), 'events', 'e1'),
      { writableUntil: Timestamp.fromMillis(Date.now() + 30 * DAY) }));
  });
  it('createdAt の変更は拒否', async () => {
    await seed();
    await assertFails(updateDoc(doc(alice(), 'events', 'e1'), { createdAt: Timestamp.now() }));
  });
  it('レーンが 11 本なら拒否、10 本なら許可', async () => {
    await seed();
    const lanes = (n) => Array.from({ length: n }, (_, i) => ({ id: `l${i}`, name: String(i + 1) }));
    await assertFails(updateDoc(doc(alice(), 'events', 'e1'), { lanes: lanes(11) }));
    await assertSucceeds(updateDoc(doc(alice(), 'events', 'e1'), { lanes: lanes(10) }));
  });
  it('レーンの名前が 11 文字なら拒否', async () => {
    await seed();
    await assertFails(updateDoc(doc(alice(), 'events', 'e1'), { lanes: [{ id: 'l1', name: 'あ'.repeat(11) }] }));
  });
  it('削除は拒否（FR-001a）', async () => {
    await seed();
    await assertFails(deleteDoc(doc(alice(), 'events', 'e1')));
  });
});

describe('players', () => {
  const ref = (db, id = 'p2') => doc(db, 'events', 'e1', 'players', id);
  it('誰でも読める', async () => {
    await seed();
    await assertSucceeds(getDoc(ref(anon(), 'p1')));
    await assertSucceeds(getDocs(collection(anon(), 'events', 'e1', 'players')));
  });
  it('サインイン済みなら作れる・更新できる', async () => {
    await seed();
    await assertSucceeds(setDoc(ref(alice()), playerData()));
    await assertSucceeds(updateDoc(ref(alice()), { handicap: 300, lane: null }));
  });
  it('未サインインでは作れない', async () => {
    await seed();
    await assertFails(setDoc(ref(anon()), playerData()));
  });
  it('名前が 21 文字なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), playerData({ name: 'あ'.repeat(21) })));
  });
  it('家族が空なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), playerData({ family: '' })));
  });
  it.each([-1, 301, 1.5])('handicap が %s なら拒否', async (handicap) => {
    await seed();
    await assertFails(setDoc(ref(alice()), playerData({ handicap })));
  });
  it('order が負なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), playerData({ order: -1 })));
  });
  it('余分なフィールドは拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), playerData({ score: 200 })));
  });
  it('期限後は作れない・消せない', async () => {
    await seed({ expired: true });
    await assertFails(setDoc(ref(alice()), playerData()));
    await assertFails(deleteDoc(ref(alice(), 'p1')));
  });
  it('期限内なら消せる', async () => {
    await seed();
    await assertSucceeds(deleteDoc(ref(alice(), 'p1')));
  });
});

describe('scores', () => {
  const ref = (db, id = 'p1_1', eventId = 'e1') => doc(db, 'events', eventId, 'scores', id);
  it('誰でも読める', async () => {
    await seed({ scores: [{ playerId: 'p1', game: 1 }] });
    await assertSucceeds(getDocs(collection(anon(), 'events', 'e1', 'scores')));
  });
  it('サインイン済みなら作れる・更新できる', async () => {
    await seed();
    await assertSucceeds(setDoc(ref(alice()), scoreData()));
    await assertSucceeds(setDoc(ref(alice()), scoreData({ rolls: [10, 7, 3, 9] })));
  });
  it('21 投までは許可', async () => {
    await seed();
    await assertSucceeds(setDoc(ref(alice()), scoreData({ rolls: Array(21).fill(5) })));
  });
  it('空の rolls も許可（ensureGameScores）', async () => {
    await seed();
    await assertSucceeds(setDoc(ref(alice(), 'p1_2'), scoreData({ game: 2, rolls: [], lane: null })));
  });
  it('未サインインでは書けない', async () => {
    await seed();
    await assertFails(setDoc(ref(anon()), scoreData()));
  });
  it.each([
    ['11', [11]], ['-1', [-1]], ['1.5', [1.5]], ['文字列', ['3']], ['21 番目が 11', [...Array(20).fill(0), 11]],
  ])('rolls に %s があれば拒否', async (_n, rolls) => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ rolls })));
  });
  it('rolls が 22 投なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ rolls: Array(22).fill(0) })));
  });
  it('rolls が配列でなければ拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ rolls: '10,7,3' })));
  });
  it('game が gameCount より大きければ拒否', async () => {
    await seed({ gameCount: 3 });
    await assertFails(setDoc(ref(alice(), 'p1_4'), scoreData({ game: 4 })));
  });
  it('game が 0 なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice(), 'p1_0'), scoreData({ game: 0 })));
  });
  it('ID と中身が食い違えば拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice(), 'p1_2'), scoreData({ game: 1 })));
    await assertFails(setDoc(ref(alice(), 'p9_1'), scoreData({ playerId: 'p1' })));
  });
  it('updatedBy が他人の uid なら拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ updatedBy: 'bob' })));
  });
  it('updatedAt がサーバーの時刻でなければ拒否', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ updatedAt: Timestamp.now() })));
  });
  it.each([-1, 301])('handicap が %s なら拒否', async (handicap) => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ handicap })));
  });
  it('余分なフィールド（点数など）は拒否（憲章 II）', async () => {
    await seed();
    await assertFails(setDoc(ref(alice()), scoreData({ total: 20 })));
  });
  it('期限後は書けない', async () => {
    await seed({ expired: true });
    await assertFails(setDoc(ref(alice()), scoreData()));
  });
  it('空のスコアは消せる（ゲームの削除）', async () => {
    await seed({ scores: [{ playerId: 'p1', game: 3, rolls: [] }] });
    await assertSucceeds(deleteDoc(ref(alice(), 'p1_3')));
  });
  it('投球のあるスコアの単独の削除は拒否', async () => {
    await seed({ scores: [{ playerId: 'p1', game: 1, rolls: [10] }] });
    await assertFails(deleteDoc(ref(alice(), 'p1_1')));
  });
  it('メンバーの削除と一緒なら、投球のあるスコアも消せる', async () => {
    await seed({ scores: [{ playerId: 'p1', game: 1, rolls: [10] }] });
    const db = alice();
    const batch = writeBatch(db);
    batch.delete(doc(db, 'events', 'e1', 'players', 'p1'));
    batch.delete(ref(db, 'p1_1'));
    await assertSucceeds(batch.commit());
  });
  it('期限後は消せない', async () => {
    await seed({ expired: true, scores: [{ playerId: 'p1', game: 3, rolls: [] }] });
    await assertFails(deleteDoc(ref(alice(), 'p1_3')));
  });
  it('最後のゲームの削除（gameCount を減らしてスコアを消す）は 1 回で書ける', async () => {
    await seed({ gameCount: 3, scores: [{ playerId: 'p1', game: 3, rolls: [] }] });
    const db = alice();
    const batch = writeBatch(db);
    batch.update(doc(db, 'events', 'e1'), { gameCount: 2 });
    batch.delete(ref(db, 'p1_3'));
    await assertSucceeds(batch.commit());
  });
});

describe('collection group と、イベントをまたぐ書き込み（憲章 VII）', () => {
  it('collectionGroup の読み取りは拒否', async () => {
    await seed();
    await assertFails(getDocs(collectionGroup(alice(), 'scores')));
    await assertFails(getDocs(collectionGroup(alice(), 'players')));
  });
  it('ほかのイベントの gameCount でしか通らない game は拒否', async () => {
    await seed({ eventId: 'A', gameCount: 1 });
    await seed({ eventId: 'B', gameCount: 5 });
    await assertFails(setDoc(doc(alice(), 'events', 'A', 'scores', 'p1_4'), scoreData({ game: 4 })));
    await assertSucceeds(setDoc(doc(alice(), 'events', 'B', 'scores', 'p1_4'), scoreData({ game: 4 })));
  });
  it('期限の切れたイベントには、ほかのイベントが期限内でも書けない', async () => {
    await seed({ eventId: 'A', expired: true });
    await seed({ eventId: 'B' });
    await assertFails(setDoc(doc(alice(), 'events', 'A', 'players', 'p2'), playerData()));
  });
  it('イベントの無いパスには書けない', async () => {
    await assertFails(setDoc(doc(alice(), 'events', 'nothing', 'players', 'p1'), playerData()));
  });
});
