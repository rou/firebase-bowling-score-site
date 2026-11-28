// ランキングの純粋関数（FR-022〜026、contracts/score-module.md）。
// 入力の entries は 1 ゲーム分の { playerId, name, family, rolls, handicap, lane }。
// lane が null（このゲームを投げない）と、rolls が空のメンバーは除く。
import { analyze, nextRoll } from './bowling.js';

const playing = (e) => e.lane !== null && e.lane !== undefined && e.rolls.length > 0;
const round1 = (v) => Math.round(v * 10) / 10;

/** 同点は同じ順位、次の順位は人数分飛ばす（FR-025）。items は key の降順に並んでいること */
function withRanks(items, key) {
  return items.map((x) => ({ rank: 1 + items.filter((y) => y[key] > x[key]).length, ...x }));
}

export function rankPlayers(entries) {
  const rows = entries.filter(playing).map((e) => {
    const scratch = analyze(e.rolls).total;
    return {
      playerId: e.playerId,
      name: e.name,
      family: e.family,
      scratch,
      handicap: e.handicap,
      total: scratch + e.handicap,
      inProgress: !nextRoll(e.rolls).done,
    };
  });
  rows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ja'));
  return withRanks(rows, 'total');
}

function familyRows(entries) {
  const fam = new Map();
  for (const e of entries.filter(playing)) {
    const f = fam.get(e.family) ?? { sum: 0, members: 0, inProgress: false };
    f.sum += analyze(e.rolls).total + e.handicap;
    f.members += 1;
    f.inProgress ||= !nextRoll(e.rolls).done;
    fam.set(e.family, f);
  }
  const rows = [...fam.entries()].map(([family, f]) => {
    const raw = f.sum / f.members;
    return { family, average: round1(raw), raw, members: f.members, inProgress: f.inProgress };
  });
  rows.sort((a, b) => b.raw - a.raw || a.family.localeCompare(b.family, 'ja'));
  return withRanks(rows, 'raw');
}

/** ゲームごとの家族別（1 人あたりのハンデ込みの平均）（FR-023） */
export function rankFamilies(entries) {
  return familyRows(entries);
}

/**
 * 通算の家族別（FR-024）。家族の全ゲームのハンデ込みの点の合計を、投げた（人数 × ゲーム）で割る。
 * members は「投げた人数 × ゲーム」の数。
 * @param {Array<Array<{playerId: string, name: string, family: string, rolls: number[], handicap: number, lane: string|null}>>} entriesByGame
 */
export function rankFamiliesOverall(entriesByGame) {
  return familyRows(entriesByGame.flat());
}
