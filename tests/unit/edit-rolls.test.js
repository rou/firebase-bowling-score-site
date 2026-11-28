import { describe, it, expect } from 'vitest';
import { replaceFrame } from '../../src/score/edit.js';
import { analyze } from '../../src/score/bowling.js';

const zeros = (n) => Array(n).fill(0);

describe('replaceFrame（FR-007、spec のストーリー 6）', () => {
  it('9 本をストライクに直しても、後ろのフレームの投球はずれない', () => {
    // 1: 9-0、2: 7-2、3: 3-3
    const before = [9, 0, 7, 2, 3, 3];
    const out = replaceFrame(before, 0, [10]);
    expect(out).toEqual([10, 7, 2, 3, 3]);
    expect(analyze(out).frames.slice(0, 3).map((f) => f.rolls)).toEqual([[10], [7, 2], [3, 3]]);
  });

  it('ストライクを 9-0 に直しても同じ', () => {
    const out = replaceFrame([10, 7, 2, 3, 3], 0, [9, 0]);
    expect(out).toEqual([9, 0, 7, 2, 3, 3]);
  });

  it('途中のフレームを直せる', () => {
    expect(replaceFrame([9, 0, 7, 2, 3, 3], 1, [7, 3])).toEqual([9, 0, 7, 3, 3, 3]);
  });

  it('10 フレーム目を直せる（オープン → スペアのときは 3 投目も入れる）', () => {
    const before = [...zeros(18), 3, 4];
    expect(replaceFrame(before, 9, [7, 3, 5])).toEqual([...zeros(18), 7, 3, 5]);
    expect(replaceFrame([...zeros(18), 10, 10, 10], 9, [9, 0])).toEqual([...zeros(18), 9, 0]);
  });

  it('元の配列は変えない', () => {
    const before = [9, 0, 7, 2];
    replaceFrame(before, 0, [10]);
    expect(before).toEqual([9, 0, 7, 2]);
  });

  it('結果が正しい並びにならないときは例外', () => {
    expect(() => replaceFrame([9, 0, 7, 2], 0, [7, 5])).toThrow();
    expect(() => replaceFrame([9, 0, 7, 2], 0, [10, 0])).toThrow();
    expect(() => replaceFrame([...zeros(18), 3, 4], 9, [3, 4, 5])).toThrow();
  });

  it('まだ投げていないフレームより先は直せない（間が空くため）', () => {
    expect(() => replaceFrame([9, 0], 3, [5, 4])).toThrow();
  });

  it('投げている途中の次のフレーム（入力中）は直せる', () => {
    expect(replaceFrame([9, 0, 7], 1, [7, 2])).toEqual([9, 0, 7, 2]);
  });
});
