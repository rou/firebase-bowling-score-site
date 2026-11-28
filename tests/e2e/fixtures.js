// 画面のテストで使う、Emulator にデータを入れる関数（T022）。
// ルールを無視して書き込むので、テストの準備にだけ使う。
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';

const DAY = 24 * 60 * 60 * 1000;
let envPromise;

export function testEnv() {
  envPromise ??= initializeTestEnvironment({
    projectId: 'demo-bowling',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8280 },
  });
  return envPromise;
}

/** Emulator のデータをすべて消す */
export async function clearAll() {
  const env = await testEnv();
  await env.clearFirestore();
}

/**
 * イベントを丸ごと入れる。
 * @param {{
 *   eventId?: string, name?: string, date?: string, gameCount?: number, expired?: boolean,
 *   lanes?: {id: string, name: string}[],
 *   players?: {id: string, name: string, family: string, lane?: string|null, handicap?: number, order?: number}[],
 *   scores?: {playerId: string, game: number, rolls?: number[], lane?: string|null, order?: number, handicap?: number, updatedBy?: string}[],
 * }} spec
 */
export async function seedEvent(spec) {
  const env = await testEnv();
  const eventId = spec.eventId ?? `e${Date.now().toString(36)}`;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'events', eventId), {
      name: spec.name ?? 'テストのイベント',
      date: spec.date ?? '2026-12-20',
      gameCount: spec.gameCount ?? 3,
      lanes: spec.lanes ?? [{ id: 'l1', name: '1' }],
      createdAt: Timestamp.fromMillis(Date.now() - DAY),
      writableUntil: Timestamp.fromMillis(Date.now() + (spec.expired ? -DAY : 2 * DAY)),
    });
    for (const [i, p] of (spec.players ?? []).entries()) {
      await setDoc(doc(db, 'events', eventId, 'players', p.id), {
        name: p.name, family: p.family, lane: p.lane ?? null, handicap: p.handicap ?? 0, order: p.order ?? i,
      });
    }
    for (const s of spec.scores ?? []) {
      const p = (spec.players ?? []).find((x) => x.id === s.playerId) ?? {};
      await setDoc(doc(db, 'events', eventId, 'scores', `${s.playerId}_${s.game}`), {
        playerId: s.playerId,
        game: s.game,
        rolls: s.rolls ?? [],
        lane: s.lane !== undefined ? s.lane : (p.lane ?? null),
        order: s.order ?? p.order ?? 0,
        handicap: s.handicap ?? p.handicap ?? 0,
        updatedAt: Timestamp.now(),
        updatedBy: s.updatedBy ?? 'seed',
      });
    }
  });
  return eventId;
}

/** スコアのドキュメントを読む（ルールを無視） */
export async function readScore(eventId, docId) {
  const env = await testEnv();
  let data = null;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDoc(doc(ctx.firestore(), 'events', eventId, 'scores', docId));
    data = snap.exists() ? snap.data() : null;
  });
  return data;
}

/** よく使う形: 1 レーン 3 人（ゲーム 1 のスコアは空） */
export function threePlayersOneLane() {
  const players = [
    { id: 'p1', name: '山田 健', family: '山田家', lane: 'l1', handicap: 0, order: 0 },
    { id: 'p2', name: '佐藤 誠', family: '佐藤家', lane: 'l1', handicap: 10, order: 1 },
    { id: 'p3', name: '山田 さき', family: '山田家', lane: 'l1', handicap: 20, order: 2 },
  ];
  return {
    lanes: [{ id: 'l1', name: '1' }],
    players,
    scores: players.map((p) => ({ playerId: p.id, game: 1, rolls: [] })),
  };
}
