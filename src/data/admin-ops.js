// 幹事の操作（イベント・メンバー・家族・レーン・ゲームの編集）。すべて runTransaction で書く。
// トランザクションの中ではクエリが使えないので、ドキュメントの ID は event-store が持つメンバーの一覧と
// gameCount から作って 1 つずつ読む（research.md の R13a）。
import { runTransaction, doc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db, authReady } from '../firebase.js';
import { authStatus } from './auth-status.js';
import { withDeadline } from './deadline.js';
import { computeWritableUntil, buildGameScores } from './event-helpers.js';
import { scoreId } from './event-store.js';

const MAX_GAMES = 10;
const MAX_LANES = 10;

export class AdminError extends Error {}

/** 通信できないための失敗か（待つのをやめた場合と、SDK がすぐ返した場合） */
export function isConnectionError(err) {
  const code = err?.code || '';
  return code === 'timeout' || code === 'unavailable' || code === 'failed-precondition' || code === 'deadline-exceeded';
}

/** Firestore のエラーを、画面に出す日本語にする */
export function friendlyError(err) {
  if (err instanceof AdminError) return err.message;
  const code = err?.code || '';
  if (code === 'timeout' || code === 'auth-config') return err.message;
  if (code === 'permission-denied') return '保存できませんでした。編集期間が終わったか、入力の内容に誤りがあります。';
  if (code === 'unavailable' || code === 'failed-precondition' || code === 'deadline-exceeded') {
    return '通信できないため保存できませんでした。電波の良い場所でもう一度お試しください。';
  }
  return err?.message || '保存できませんでした。';
}

const eventRef = (eventId) => doc(db, 'events', eventId);
const playerRef = (eventId, playerId) => doc(db, 'events', eventId, 'players', playerId);
const scoreRef = (eventId, id) => doc(db, 'events', eventId, 'scores', id);

/**
 * 認証を待つ所から書き終わるまでの全体に、上限（10 秒）をかけて実行する（002 の research.md の R102）。
 * 識別が設定の誤りで止まっていれば、`auth-config` のエラーですぐ失敗する（005 の R405）。
 * 入力の確かめは、これを呼ぶ前に済ませる（002 の FR-106）。
 * @template T
 * @param {(uid: string) => Promise<T>} fn
 * @returns {Promise<T>}
 */
function connected(fn) {
  // 設定の誤りで識別できないときは、10 秒待たずに失敗する（005 の FR-406、R405）
  return withDeadline(authStatus.waitForAuth(authReady).then(fn));
}

/** スコアのドキュメントを書くときに必ず付ける項目（data-model.md の scores.updatedAt・scores.updatedBy） */
const stamp = (u) => ({ updatedAt: serverTimestamp(), updatedBy: u });

async function readEvent(tx, eventId) {
  const snap = await tx.get(eventRef(eventId));
  if (!snap.exists()) throw new AdminError('イベントが見つかりません。');
  return snap.data();
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, '').slice(0, 12);

// ---------------- イベント ----------------

/**
 * data-model.md の events.name・events.date・events.gameCount を受け取って作る。
 * @returns {Promise<string>} eventId（Firestore の自動 ID）
 */
export async function createEvent({ name, date, gameCount }) {
  const writableUntil = computeWritableUntil(date);
  if (writableUntil.getTime() <= Date.now()) throw new AdminError('イベント日が過去のため作れません。日付を確かめてください。');
  if (!Number.isInteger(gameCount) || gameCount < 1 || gameCount > MAX_GAMES) throw new AdminError('ゲーム数は 1〜10 にしてください。');
  const ref = doc(collection(db, 'events'));
  await connected(() => runTransaction(db, async (tx) => {
    tx.set(ref, {
      name: name.trim(),
      date,
      gameCount,
      lanes: [],
      createdAt: serverTimestamp(),
      writableUntil: Timestamp.fromDate(writableUntil),
    });
  }));
  return ref.id;
}

/** 名前と日付の変更。writableUntil は変えない（FR-036） */
export async function updateEvent(eventId, { name, date }) {
  computeWritableUntil(date); // 形式の確認
  await connected(() => runTransaction(db, async (tx) => {
    await readEvent(tx, eventId);
    tx.update(eventRef(eventId), { name: name.trim(), date });
  }));
}

// ---------------- メンバーと家族 ----------------

/**
 * data-model.md の players.name・players.family・players.lane・players.handicap・players.order。
 * スコアのドキュメントが既にあるゲームのぶんだけ、スコアも作る（data-model.md の「作る時期」）。
 */
export async function addPlayer(eventId, store, { name, family, lane = null, handicap = 0, order }) {
  const pref = doc(collection(db, 'events', eventId, 'players'));
  const started = new Set([1]);
  for (const s of store.state.scores.values()) started.add(s.game);
  const nextOrder = order ?? store.state.players.length;
  await connected((u) => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    const player = { name: name.trim(), family: family.trim(), lane, handicap, order: nextOrder };
    tx.set(pref, player);
    for (const g of started) {
      if (g > ev.gameCount) continue;
      const [s] = buildGameScores({ players: [{ id: pref.id, ...player }], game: g, previous: g === 1 ? null : new Map(), existing: new Set() });
      tx.set(scoreRef(eventId, scoreId(pref.id, g)), { ...s, ...stamp(u) });
    }
  }));
  return pref.id;
}

export async function updatePlayer(eventId, playerId, fields) {
  await connected(() => runTransaction(db, async (tx) => {
    const snap = await tx.get(playerRef(eventId, playerId));
    if (!snap.exists()) throw new AdminError('メンバーが見つかりません。');
    const next = { ...snap.data(), ...fields };
    if (typeof next.name === 'string') next.name = next.name.trim();
    if (typeof next.family === 'string') next.family = next.family.trim();
    tx.set(playerRef(eventId, playerId), next);
  }));
}

/** メンバーと、そのメンバーのスコアをまとめて消す */
export async function deletePlayer(eventId, store, playerId) {
  await connected(() => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    const refs = [];
    for (let g = 1; g <= ev.gameCount; g++) refs.push(scoreRef(eventId, scoreId(playerId, g)));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    tx.delete(playerRef(eventId, playerId));
    snaps.forEach((s, i) => { if (s.exists()) tx.delete(refs[i]); });
  }));
}

/**
 * その家族のメンバー全員の players.family を 1 回で書き換える（FR-003）。
 * playerIds を渡すと、手元の一覧ではなくその ID のメンバーを対象にする（続けて名前を変えるとき。002 の R105a）。
 */
export async function renameFamily(eventId, store, from, to, playerIds = null) {
  const name = to.trim();
  if (!name) throw new AdminError('家族の名前を入れてください。');
  const ids = playerIds ?? store.state.players.filter((p) => p.family === from).map((p) => p.id);
  await connected(() => runTransaction(db, async (tx) => {
    const snaps = await Promise.all(ids.map((id) => tx.get(playerRef(eventId, id))));
    snaps.forEach((s, i) => {
      if (s.exists() && s.data().family === from) tx.update(playerRef(eventId, ids[i]), { family: name });
    });
  }));
}

// ---------------- レーン ----------------

export async function addLane(eventId, name) {
  const n = name.trim();
  if (!n) throw new AdminError('レーンの名前（番号）を入れてください。');
  await connected(() => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    if (ev.lanes.length >= MAX_LANES) throw new AdminError('レーンは 10 本までです。');
    tx.update(eventRef(eventId), { lanes: [...ev.lanes, { id: newId(), name: n }] });
  }));
}

export async function renameLane(eventId, laneId, name) {
  const n = name.trim();
  if (!n) throw new AdminError('レーンの名前（番号）を入れてください。');
  await connected(() => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    tx.update(eventRef(eventId), { lanes: ev.lanes.map((l) => (l.id === laneId ? { ...l, name: n } : l)) });
  }));
}

/** 投球のあるスコアが割り当てられているかどうか（FR-004a）。画面でボタンを押せなくするのに使う */
export function laneHasRolls(store, laneId) {
  for (const s of store.state.scores.values()) if (s.lane === laneId && s.rolls.length > 0) return true;
  return false;
}

/**
 * FR-004a: 投球のあるスコアが指しているレーンは削除できない。
 * それ以外は、そのレーンを指す players.lane と scores.lane を null にしてから消す。
 */
export async function deleteLane(eventId, store, laneId) {
  const playerIds = store.state.players.map((p) => p.id);
  await connected((u) => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    const sRefs = [];
    for (const pid of playerIds) for (let g = 1; g <= ev.gameCount; g++) sRefs.push(scoreRef(eventId, scoreId(pid, g)));
    const pRefs = playerIds.map((pid) => playerRef(eventId, pid));
    const [sSnaps, pSnaps] = await Promise.all([
      Promise.all(sRefs.map((r) => tx.get(r))),
      Promise.all(pRefs.map((r) => tx.get(r))),
    ]);
    const used = sSnaps.filter((s) => s.exists() && s.data().lane === laneId);
    if (used.some((s) => (s.data().rolls ?? []).length > 0)) {
      throw new AdminError('投球のあるメンバーが割り当てられているため、このレーンは削除できません。先に割り当てを変えてください。');
    }
    for (const s of used) tx.update(s.ref, { lane: null, ...stamp(u) });
    pSnaps.forEach((p) => { if (p.exists() && p.data().lane === laneId) tx.update(p.ref, { lane: null }); });
    tx.update(eventRef(eventId), { lanes: ev.lanes.filter((l) => l.id !== laneId) });
  }));
}

// ---------------- ゲームごとの割り当て ----------------

/**
 * そのゲームのスコアが無いメンバーのぶんを作る。ゲーム 2 以降は直前のゲームの値を写す。
 * 既にあるドキュメントは作らないので、複数の端末が同時に開いても二重に作らない。
 * @returns {Promise<number>} 作ったドキュメントの数
 */
export async function ensureGameScores(eventId, store, game) {
  const players = store.state.players;
  if (players.length === 0) return 0;
  const missing = players.some((p) => !store.state.scores.has(scoreId(p.id, game)));
  if (!missing) return 0;
  return connected((u) => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    if (game < 1 || game > ev.gameCount) return 0;
    const curRefs = players.map((p) => scoreRef(eventId, scoreId(p.id, game)));
    const prevRefs = game > 1 ? players.map((p) => scoreRef(eventId, scoreId(p.id, game - 1))) : [];
    const [cur, prev] = await Promise.all([
      Promise.all(curRefs.map((r) => tx.get(r))),
      Promise.all(prevRefs.map((r) => tx.get(r))),
    ]);
    const existing = new Set(players.filter((_, i) => cur[i].exists()).map((p) => p.id));
    let previous = null;
    if (game > 1) {
      previous = new Map();
      prev.forEach((s, i) => {
        if (s.exists()) { const d = s.data(); previous.set(players[i].id, { lane: d.lane ?? null, order: d.order ?? 0, handicap: d.handicap ?? 0 }); }
      });
    }
    const built = buildGameScores({ players, game, previous, existing });
    for (const s of built) tx.set(scoreRef(eventId, scoreId(s.playerId, game)), { ...s, ...stamp(u) });
    return built.length;
  }));
}

/** data-model.md の scores.lane・scores.order・scores.handicap を、あるゲームのぶんだけ変える */
export async function setAssignment(eventId, game, playerId, { lane, order, handicap }) {
  await connected((u) => runTransaction(db, async (tx) => {
    const ref = scoreRef(eventId, scoreId(playerId, game));
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new AdminError('このゲームの割り当てがまだありません。画面を開き直してください。');
    const patch = {};
    if (lane !== undefined) patch.lane = lane;
    if (order !== undefined) patch.order = order;
    if (handicap !== undefined) patch.handicap = handicap;
    tx.update(ref, { ...patch, ...stamp(u) });
  }));
}

// ---------------- ゲームの追加と削除（US6） ----------------

/** data-model.md の events.gameCount を 1 増やす。スコアは ensureGameScores が作る */
export async function addGame(eventId) {
  return connected(() => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    if (ev.gameCount >= MAX_GAMES) throw new AdminError('ゲームは 10 回までです。');
    tx.update(eventRef(eventId), { gameCount: ev.gameCount + 1 });
    return ev.gameCount + 1;
  }));
}

/** 最後のゲームに投球があるか（FR-006a） */
export function lastGameHasRolls(store) {
  const g = store.state.event?.gameCount ?? 0;
  for (const s of store.state.scores.values()) if (s.game === g && s.rolls.length > 0) return true;
  return false;
}

/**
 * 最後のゲームを消す（research.md の R14）。data-model.md の scores.rolls がすべて空のときだけ。
 * ほかの端末の投球と同時になっても、トランザクションの衝突で片方がやり直しになる。
 */
export async function deleteLastGame(eventId, store) {
  const playerIds = store.state.players.map((p) => p.id);
  await connected(() => runTransaction(db, async (tx) => {
    const ev = await readEvent(tx, eventId);
    const g = ev.gameCount;
    if (g <= 1) throw new AdminError('ゲームは 1 回以上必要です。');
    const refs = playerIds.map((pid) => scoreRef(eventId, scoreId(pid, g)));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    if (snaps.some((s) => s.exists() && (s.data().rolls ?? []).length > 0)) {
      throw new AdminError(`ゲーム ${g} には投球が記録されているため、削除できません。`);
    }
    tx.update(eventRef(eventId), { gameCount: g - 1 });
    snaps.forEach((s) => { if (s.exists()) tx.delete(s.ref); });
  }));
}
