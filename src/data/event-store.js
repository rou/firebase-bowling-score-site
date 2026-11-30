// イベント・メンバー・スコアの監視と、メモリ上の状態（FR-027、research.md の R15）。
// 監視はイベントごとに 1 回だけ張り、画面を切り替えても張り直さない。
import { doc, collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase.js';
import { isValidRolls } from '../score/bowling.js';

/**
 * @typedef {{ name: string, date: string, gameCount: number, lanes: {id: string, name: string}[],
 *   createdAt: any, writableUntil: any }} EventDoc
 * @typedef {{ id: string, name: string, family: string, lane: string|null, handicap: number, order: number }} Player
 * @typedef {{ id: string, playerId: string, game: number, rolls: number[], lane: string|null, order: number,
 *   handicap: number, updatedBy: string|null, updatedAtMs: number|null, pending: boolean }} Score
 * @typedef {{ docId: string, rolls: number[], updatedBy: string|null, version: number|null, hasPendingWrites: boolean, fromCache: boolean }} ScoreChange
 */

/**
 * サーバーの Timestamp を、比べられる数（マイクロ秒）にする。無ければ null（012 の R1104）
 * @param {{ seconds: number, nanoseconds: number } | null | undefined} ts
 */
export function versionOf(ts) {
  if (!ts || typeof ts.seconds !== 'number') return null;
  return ts.seconds * 1e6 + Math.floor((ts.nanoseconds ?? 0) / 1000);
}

const stores = new Map();

/** @param {string} eventId */
export function getEventStore(eventId) {
  if (!stores.has(eventId)) stores.set(eventId, createEventStore(eventId));
  return stores.get(eventId);
}

function createEventStore(eventId) {
  const state = {
    eventId,
    /** @type {EventDoc | null} */ event: null,
    eventMissing: false,
    /** @type {Player[]} */ players: [],
    /** @type {Map<string, Score>} */ scores: new Map(),
    loaded: { event: false, players: false, scores: false },
    fromCache: true,
    hasPendingWrites: false,
    error: null,
    /** 読み込んだ rolls が不正だったドキュメントの ID */
    invalid: new Set(),
  };
  const listeners = new Set();
  const changeListeners = new Set();
  /** 表示に重ねる値（rollsOf）と、送信待ちか（isPending）。012 で別にした（contracts/outbox-settle.md） */
  /** @type {(docId: string) => number[] | null} */
  let overlay = () => null;
  /** @type {(docId: string) => number[] | null} */
  let pendingOverlay = () => null;

  let scheduled = false;
  const notify = () => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      for (const fn of listeners) fn(state);
    });
  };
  const onError = (err) => { state.error = err; notify(); };

  onSnapshot(doc(db, 'events', eventId), { includeMetadataChanges: true }, (snap) => {
    state.loaded.event = true;
    state.fromCache = snap.metadata.fromCache;
    if (!snap.exists()) {
      // キャッシュに無いだけのことがあるので、サーバーから確かめたときだけ「無い」とする
      state.eventMissing = !snap.metadata.fromCache;
      state.event = null;
    } else {
      state.eventMissing = false;
      state.event = /** @type {EventDoc} */ (snap.data());
    }
    notify();
  }, onError);

  onSnapshot(collection(db, 'events', eventId, 'players'), (snap) => {
    state.loaded.players = true;
    state.players = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    notify();
  }, onError);

  onSnapshot(collection(db, 'events', eventId, 'scores'), { includeMetadataChanges: true }, (snap) => {
    state.loaded.scores = true;
    state.hasPendingWrites = snap.metadata.hasPendingWrites;
    for (const change of snap.docChanges({ includeMetadataChanges: true })) {
      const id = change.doc.id;
      if (change.type === 'removed') { state.scores.delete(id); state.invalid.delete(id); continue; }
      const d = change.doc.data();
      let rolls = Array.isArray(d.rolls) ? d.rolls : [];
      // 並びの正しさはクライアントで確かめる（憲章 II）。不正なものは空として扱う
      if (!isValidRolls(rolls)) { state.invalid.add(id); rolls = []; } else state.invalid.delete(id);
      state.scores.set(id, {
        id,
        playerId: d.playerId,
        game: d.game,
        rolls,
        lane: d.lane ?? null,
        order: d.order ?? 0,
        handicap: d.handicap ?? 0,
        updatedBy: d.updatedBy ?? null,
        updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : null,
        pending: change.doc.metadata.hasPendingWrites,
      });
      const ev = {
        docId: id,
        rolls,
        updatedBy: d.updatedBy ?? null,
        version: versionOf(d.updatedAt),
        hasPendingWrites: change.doc.metadata.hasPendingWrites,
        fromCache: snap.metadata.fromCache,
      };
      for (const fn of changeListeners) fn(ev);
    }
    notify();
  }, onError);

  return {
    eventId,
    get state() { return state; },
    /** @param {(s: typeof state) => void} fn */
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    /** サーバーから届いたスコアの変化を受け取る（上書きの検出、FR-031） */
    onScoreChange(fn) { changeListeners.add(fn); return () => changeListeners.delete(fn); },
    /**
     * 表示に重ねる関数を設定する（T039）。pendingFn を省いたら rollsFn で「送信待ち」かを決める
     * @param {(docId: string) => number[] | null} rollsFn
     * @param {(docId: string) => number[] | null} [pendingFn]
     */
    setOverlay(rollsFn, pendingFn = rollsFn) { overlay = rollsFn; pendingOverlay = pendingFn; notify(); },
    refresh: notify,
    /** 画面に出す rolls（送信待ちの操作を重ねたもの） */
    rollsOf(docId) {
      const o = overlay(docId);
      if (o) return o;
      return state.scores.get(docId)?.rolls ?? [];
    },
    /** 送信待ちの操作があるか（送り終えたつなぎの表示は含めない。012 の FR-1106） */
    isPending(docId) { return pendingOverlay(docId) !== null; },
  };
}

export const scoreId = (playerId, game) => `${playerId}_${game}`;

export function parseScoreId(docId) {
  const i = docId.lastIndexOf('_');
  return { playerId: docId.slice(0, i), game: Number(docId.slice(i + 1)) };
}
