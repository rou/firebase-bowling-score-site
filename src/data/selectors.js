// event-store の状態から、画面で使う形を取り出す関数。
import { scoreId } from './event-store.js';

/** @param {import('./event-store.js').EventDoc | null} event */
export const lanesOf = (event) => (event?.lanes ?? []);

/** events.lanes に無いレーンは null（割り当て無し）として扱う（research.md の R13a） */
export function validLane(event, laneId) {
  if (!laneId) return null;
  return lanesOf(event).some((l) => l.id === laneId) ? laneId : null;
}

export function laneName(event, laneId) {
  const l = lanesOf(event).find((x) => x.id === laneId);
  return l ? `レーン ${l.name}` : '割り当て無し';
}

/** そのゲームのスコアのドキュメントが 1 つでもあるか（data-model.md の「作る時期」） */
export function gameStarted(state, game) {
  for (const s of state.scores.values()) if (s.game === game) return true;
  return false;
}

/** 家族の名前の一覧 */
export function familiesOf(players) {
  return [...new Set(players.map((p) => p.family))].sort((a, b) => a.localeCompare(b, 'ja'));
}

/**
 * 1 ゲーム分のメンバーの一覧。レーンの並び → 投球順 → 名前 の順に並べる。
 * @param {ReturnType<import('./event-store.js').getEventStore>} store
 * @param {number} game
 */
export function gameEntries(store, game) {
  const { state } = store;
  const lanes = lanesOf(state.event);
  const laneIndex = (id) => {
    const i = lanes.findIndex((l) => l.id === id);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const entries = state.players.map((p) => {
    const docId = scoreId(p.id, game);
    const s = state.scores.get(docId);
    return {
      playerId: p.id,
      name: p.name,
      family: p.family,
      docId,
      exists: Boolean(s),
      rolls: s ? store.rollsOf(docId) : [],
      handicap: s ? s.handicap : p.handicap,
      lane: s ? validLane(state.event, s.lane) : null,
      order: s ? s.order : p.order,
      pending: store.isPending(docId),
    };
  });
  entries.sort((a, b) => laneIndex(a.lane) - laneIndex(b.lane) || a.order - b.order || a.name.localeCompare(b.name, 'ja'));
  return entries;
}

/** 編集の期限を過ぎたか（FR-036） */
export function isExpired(event, now = Date.now()) {
  const t = event?.writableUntil;
  if (!t?.toMillis) return false;
  return now >= t.toMillis();
}
