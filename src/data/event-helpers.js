// イベントの作成と、新しいゲームのスコアの初期値を決める純粋関数。

const JST_OFFSET_HOURS = 9;

/**
 * 書き込みの期限: イベント日の翌日の 23:59:59（日本時間）（FR-036、data-model.md の events.writableUntil）
 * @param {string} date 'YYYY-MM-DD'
 * @returns {Date}
 */
export function computeWritableUntil(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m) throw new Error('日付は YYYY-MM-DD の形で入れてください');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new Error('存在しない日付です');
  }
  return new Date(Date.UTC(y, mo - 1, d + 1, 23 - JST_OFFSET_HOURS, 59, 59));
}

/**
 * 新しいゲームのスコアのドキュメントの中身（updatedAt・updatedBy を除く）を作る。
 * data-model.md の scores.lane・scores.order・scores.handicap と「作る時期」。
 * @param {{
 *   players: {id: string, lane: string|null, handicap: number, order: number}[],
 *   game: number,
 *   previous: Map<string, {lane: string|null, order: number, handicap: number}> | null,
 *   existing: Set<string>,
 * }} args previous はゲーム 1 なら null、それ以外は直前のゲームのスコア（playerId → 値）
 */
export function buildGameScores({ players, game, previous, existing }) {
  return players
    .filter((p) => !existing.has(p.id))
    .map((p) => {
      if (!previous) {
        return { playerId: p.id, game, rolls: [], lane: p.lane ?? null, order: p.order, handicap: p.handicap };
      }
      const prev = previous.get(p.id);
      return prev
        ? { playerId: p.id, game, rolls: [], lane: prev.lane ?? null, order: prev.order, handicap: prev.handicap }
        : { playerId: p.id, game, rolls: [], lane: null, order: p.order, handicap: p.handicap };
    });
}
