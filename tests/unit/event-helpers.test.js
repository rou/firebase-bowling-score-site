import { describe, it, expect } from 'vitest';
import { computeWritableUntil, buildGameScores } from '../../src/data/event-helpers.js';

describe('computeWritableUntil: イベント日の翌日の 23:59:59（日本時間）', () => {
  it.each([
    ['2026-12-20', '2026-12-21T23:59:59+09:00'],
    ['2026-01-31', '2026-02-01T23:59:59+09:00'],
    ['2026-02-28', '2026-03-01T23:59:59+09:00'],
    ['2028-02-28', '2028-02-29T23:59:59+09:00'],
    ['2026-12-31', '2027-01-01T23:59:59+09:00'],
  ])('%s → %s', (date, expected) => {
    expect(computeWritableUntil(date).getTime()).toBe(new Date(expected).getTime());
  });

  it.each(['2026/12/20', '2026-13-01', '2026-02-30', '', null])('不正な日付 %s は例外', (date) => {
    expect(() => computeWritableUntil(date)).toThrow();
  });
});

describe('buildGameScores: 新しいゲームのスコアの初期値', () => {
  const players = [
    { id: 'p1', name: 'A', family: 'X', lane: 'l1', handicap: 0, order: 0 },
    { id: 'p2', name: 'B', family: 'X', lane: 'l2', handicap: 10, order: 1 },
    { id: 'p3', name: 'C', family: 'Y', lane: null, handicap: 20, order: 2 },
  ];

  it('ゲーム 1 はメンバーの初期値を使う', () => {
    const out = buildGameScores({ players, game: 1, previous: null, existing: new Set() });
    expect(out).toEqual([
      { playerId: 'p1', game: 1, rolls: [], lane: 'l1', order: 0, handicap: 0 },
      { playerId: 'p2', game: 1, rolls: [], lane: 'l2', order: 1, handicap: 10 },
      { playerId: 'p3', game: 1, rolls: [], lane: null, order: 2, handicap: 20 },
    ]);
  });

  it('ゲーム 2 以降は直前のゲームの lane・order・handicap を引き継ぐ', () => {
    const previous = new Map([
      ['p1', { lane: 'l2', order: 3, handicap: 5 }],
      ['p2', { lane: 'l1', order: 0, handicap: 40 }],
      ['p3', { lane: 'l1', order: 1, handicap: 25 }],
    ]);
    const out = buildGameScores({ players, game: 2, previous, existing: new Set() });
    expect(out.map(({ playerId, lane, order, handicap }) => ({ playerId, lane, order, handicap }))).toEqual([
      { playerId: 'p1', lane: 'l2', order: 3, handicap: 5 },
      { playerId: 'p2', lane: 'l1', order: 0, handicap: 40 },
      { playerId: 'p3', lane: 'l1', order: 1, handicap: 25 },
    ]);
    expect(out.every((s) => s.game === 2 && s.rolls.length === 0)).toBe(true);
  });

  it('直前のゲームに記録が無いメンバーは、割り当て無し（lane: null）で、ハンデと投球順は初期値', () => {
    const previous = new Map([['p1', { lane: 'l1', order: 0, handicap: 0 }]]);
    const out = buildGameScores({ players, game: 2, previous, existing: new Set() });
    expect(out.find((s) => s.playerId === 'p2')).toEqual({ playerId: 'p2', game: 2, rolls: [], lane: null, order: 1, handicap: 10 });
  });

  it('既にドキュメントがあるメンバーは作らない', () => {
    const out = buildGameScores({ players, game: 1, previous: null, existing: new Set(['p1', 'p3']) });
    expect(out.map((s) => s.playerId)).toEqual(['p2']);
  });
});
