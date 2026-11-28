import { describe, it, expect } from 'vitest';
import { rankPlayers, rankFamilies, rankFamiliesOverall } from '../../src/score/ranking.js';

/** 合計が total（0〜90）になる、終わったゲーム（全フレームがオープン） */
function game(total) {
  const rolls = [];
  let rest = total;
  for (let f = 0; f < 10; f++) {
    const a = Math.min(9, rest);
    rest -= a;
    rolls.push(a, 0);
  }
  if (rest !== 0) throw new Error('90 点までしか作れない');
  return rolls;
}
const entry = (playerId, family, rolls, handicap = 0, lane = 'l1') => ({ playerId, name: playerId, family, rolls, handicap, lane });

describe('rankPlayers（FR-022、FR-025、FR-026）', () => {
  it('ハンデ込みの点の高い順に並べ、ハンデなし・ハンデ・ハンデ込みを返す', () => {
    const r = rankPlayers([
      entry('a', 'X', game(50), 0),
      entry('b', 'X', game(40), 20),
      entry('c', 'Y', game(55), 0),
    ]);
    expect(r.map((x) => [x.playerId, x.rank, x.scratch, x.handicap, x.total])).toEqual([
      ['b', 1, 40, 20, 60],
      ['c', 2, 55, 0, 55],
      ['a', 3, 50, 0, 50],
    ]);
  });

  it('同点は同じ順位、次の順位は人数分飛ぶ（1, 1, 3）', () => {
    const r = rankPlayers([entry('a', 'X', game(50)), entry('b', 'X', game(50)), entry('c', 'Y', game(40))]);
    expect(r.map((x) => x.rank)).toEqual([1, 1, 3]);
  });

  it('ハンデで同点になった場合も同じ順位', () => {
    const r = rankPlayers([entry('a', 'X', game(50), 0), entry('b', 'X', game(40), 10)]);
    expect(r.map((x) => x.rank)).toEqual([1, 1]);
  });

  it('lane が null（このゲームを投げない）のメンバーは除く', () => {
    const r = rankPlayers([entry('a', 'X', game(50)), entry('b', 'X', game(80), 0, null)]);
    expect(r.map((x) => x.playerId)).toEqual(['a']);
  });

  it('rolls が空のメンバーは出さない', () => {
    const r = rankPlayers([entry('a', 'X', game(50)), entry('b', 'X', [])]);
    expect(r.map((x) => x.playerId)).toEqual(['a']);
  });

  it('途中のメンバーは今の点で並べ、inProgress を true にする', () => {
    const r = rankPlayers([entry('a', 'X', game(30)), entry('b', 'X', [9, 0, 9, 0, 9, 0, 9, 0])]);
    expect(r.map((x) => [x.playerId, x.total, x.inProgress])).toEqual([['b', 36, true], ['a', 30, false]]);
  });
});

describe('rankFamilies（FR-023）', () => {
  it('投げた家族メンバー 1 人あたりのハンデ込みの平均で並べ、小数第 1 位に丸める', () => {
    const r = rankFamilies([
      entry('a', '山田家', game(50), 0),
      entry('b', '山田家', game(40), 10),
      entry('c', '山田家', game(31), 0),
      entry('d', '佐藤家', game(45), 0),
    ]);
    // 山田家: (50 + 50 + 31) / 3 = 43.666… → 43.7、佐藤家: 45
    expect(r.map((x) => [x.family, x.rank, x.average, x.members])).toEqual([
      ['佐藤家', 1, 45, 1],
      ['山田家', 2, 43.7, 3],
    ]);
  });

  it('丸める前の値で並べる（43.66… と 43.7 は同点にしない）', () => {
    const r = rankFamilies([
      entry('a', 'A', game(50)), entry('b', 'A', game(50)), entry('c', 'A', game(31)), // 43.666…
      entry('d', 'B', game(44)), entry('e', 'B', game(43)), entry('f', 'B', game(44)), // 43.666…
      entry('g', 'C', game(437 - 400)), entry('h', 'C', game(50)), // 43.5
    ]);
    expect(r.map((x) => [x.family, x.rank])).toEqual([['A', 1], ['B', 1], ['C', 3]]);
  });

  it('lane が null のメンバーと、投球の無いメンバーは平均に入れない', () => {
    const r = rankFamilies([entry('a', 'A', game(60)), entry('b', 'A', game(0), 0, null), entry('c', 'A', [])]);
    expect(r).toEqual([{ rank: 1, family: 'A', average: 60, raw: 60, members: 1, inProgress: false }]);
  });

  it('家族の中に途中のメンバーがいれば inProgress', () => {
    const r = rankFamilies([entry('a', 'A', game(60)), entry('b', 'A', [9])]);
    expect(r[0].inProgress).toBe(true);
  });

  it('1 家族だけなら 1 行', () => {
    expect(rankFamilies([entry('a', 'A', game(10)), entry('b', 'A', game(20))])).toHaveLength(1);
  });
});

describe('rankFamiliesOverall（FR-024）', () => {
  it('家族の全ゲームのハンデ込みの点の合計を、投げた（人数 × ゲーム）で割る', () => {
    const g1 = [entry('a', 'A', game(50), 10), entry('b', 'A', game(30), 0), entry('c', 'B', game(70), 0)];
    const g2 = [entry('a', 'A', game(40), 20), entry('b', 'A', game(0), 0, null), entry('c', 'B', game(50), 0)];
    // A: (60 + 30 + 60) / 3 = 50、B: (70 + 50) / 2 = 60
    const r = rankFamiliesOverall([g1, g2]);
    expect(r.map((x) => [x.family, x.rank, x.average, x.members])).toEqual([
      ['B', 1, 60, 2],
      ['A', 2, 50, 3],
    ]);
  });

  it('ゲームごとにハンデが違う場合は、そのゲームのハンデを使う', () => {
    const r = rankFamiliesOverall([[entry('a', 'A', game(50), 0)], [entry('a', 'A', game(50), 30)]]);
    expect(r[0].average).toBe(65);
  });
});
