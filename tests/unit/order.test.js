import { describe, it, expect } from 'vitest';
import { nextPlayerInLane } from '../../src/score/order.js';

const done = [...Array(18).fill(0), 3, 4]; // 10 フレーム目がオープンで終わり
const e = (playerId, rolls = []) => ({ playerId, rolls });

describe('nextPlayerInLane（FR-014）', () => {
  it('次の人に移る', () => {
    expect(nextPlayerInLane([e('a'), e('b'), e('c')], 'a')).toBe('b');
  });
  it('最後の人の次は最初の人', () => {
    expect(nextPlayerInLane([e('a'), e('b'), e('c')], 'c')).toBe('a');
  });
  it('10 フレームを終えた人は飛ばす', () => {
    expect(nextPlayerInLane([e('a'), e('b', done), e('c')], 'a')).toBe('c');
    expect(nextPlayerInLane([e('a'), e('b'), e('c', done)], 'b')).toBe('a');
  });
  it('ほかの人が全員終わっていれば、自分の番が続く', () => {
    expect(nextPlayerInLane([e('a', done), e('b'), e('c', done)], 'b')).toBe('b');
  });
  it('全員が終わったら null', () => {
    expect(nextPlayerInLane([e('a', done), e('b', done)], 'a')).toBeNull();
  });
  it('今の人が一覧に無ければ、最初のまだ終わっていない人', () => {
    expect(nextPlayerInLane([e('a', done), e('b'), e('c')], 'zzz')).toBe('b');
    expect(nextPlayerInLane([e('a'), e('b')], null)).toBe('a');
  });
  it('空の一覧なら null', () => {
    expect(nextPlayerInLane([], 'a')).toBeNull();
  });
});
