// 次に入力するメンバーを決める純粋関数（FR-014、contracts/score-module.md）。
import { nextRoll } from './bowling.js';

/**
 * @param {{playerId: string, rolls: number[]}[]} entries 1 レーン・1 ゲーム分（投球順に並んでいる）
 * @param {string | null} currentPlayerId
 * @returns {string | null}
 */
export function nextPlayerInLane(entries, currentPlayerId) {
  if (entries.length === 0) return null;
  const notDone = (e) => !nextRoll(e.rolls).done;
  const i = entries.findIndex((e) => e.playerId === currentPlayerId);
  if (i < 0) return entries.find(notDone)?.playerId ?? null;
  for (let k = 1; k <= entries.length; k++) {
    const e = entries[(i + k) % entries.length];
    if (notDone(e)) return e.playerId;
  }
  return null;
}
