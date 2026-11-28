import { describe, it, expect } from 'vitest';
import { nextRoll, analyze, frameMarks, isValidRolls, applyRoll } from '../../src/score/bowling.js';

const zeros = (n) => Array(n).fill(0);
const tenth = (...r) => [...zeros(18), ...r];

describe('analyze: 合計点（contracts/score-module.md の必須ケース）', () => {
  it.each([
    ['オールガター', zeros(20), 0],
    ['パーフェクト', Array(12).fill(10), 300],
    ['オールスペア（5-5、最後は 5）', Array(21).fill(5), 150],
    ['ストライクとスペアの組み合わせ', [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1], 167],
    ['10 フレーム目がオープン', tenth(3, 4), 7],
    ['10 フレーム目がスペア', tenth(7, 3, 5), 15],
    ['10 フレーム目が X, X, X', tenth(10, 10, 10), 30],
    ['10 フレーム目が X のあとスペア', tenth(10, 7, 3), 20],
  ])('%s', (_name, rolls, total) => {
    const a = analyze(rolls);
    expect(a.total).toBe(total);
    expect(a.frames).toHaveLength(10);
    expect(a.frames[9].cumulative).toBe(total);
  });

  it('累計点はフレームごとに積み上がる', () => {
    const a = analyze([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1]);
    expect(a.frames.map((f) => f.cumulative)).toEqual([20, 39, 48, 66, 74, 84, 90, 120, 148, 167]);
  });

  it('途中（ボーナス待ち）の累計点は null', () => {
    const a = analyze([10, 3]);
    expect(a.frames[0].cumulative).toBeNull();
    expect(a.frames[1].cumulative).toBeNull();
    expect(a.total).toBe(0);
  });

  it('スペアのボーナス待ちも null、決まったフレームまでは累計が出る', () => {
    const a = analyze([3, 4, 6, 4]);
    expect(a.frames[0].cumulative).toBe(7);
    expect(a.frames[1].cumulative).toBeNull();
    expect(a.total).toBe(7);
  });

  it('投球が無いときは 0 点で、全フレームが空', () => {
    const a = analyze([]);
    expect(a.total).toBe(0);
    expect(a.frames.every((f) => f.rolls.length === 0 && f.cumulative === null)).toBe(true);
  });

  it('フレームごとの投球に分ける', () => {
    const a = analyze([10, 7, 3, 9]);
    expect(a.frames.slice(0, 4).map((f) => f.rolls)).toEqual([[10], [7, 3], [9], []]);
  });
});

describe('nextRoll: 次の投球', () => {
  it('最初は 1 フレーム目の 1 投目で、ピンは 10 本', () => {
    expect(nextRoll([])).toEqual({ done: false, frame: 0, ball: 0, maxPins: 10 });
  });
  it('7 本倒したら 2 投目で、残りは 3 本', () => {
    expect(nextRoll([7])).toEqual({ done: false, frame: 0, ball: 1, maxPins: 3 });
  });
  it('ストライクの後は次のフレームの 1 投目', () => {
    expect(nextRoll([10])).toEqual({ done: false, frame: 1, ball: 0, maxPins: 10 });
  });
  it('10 フレーム目の X の後は、ピンが全部立った 2 投目', () => {
    expect(nextRoll(tenth(10))).toEqual({ done: false, frame: 9, ball: 1, maxPins: 10 });
  });
  it('10 フレーム目の X, 7 の後は、残り 3 本の 3 投目', () => {
    expect(nextRoll(tenth(10, 7))).toEqual({ done: false, frame: 9, ball: 2, maxPins: 3 });
  });
  it('10 フレーム目の X, X の後は、ピンが全部立った 3 投目', () => {
    expect(nextRoll(tenth(10, 10))).toEqual({ done: false, frame: 9, ball: 2, maxPins: 10 });
  });
  it('10 フレーム目のスペアの後は、ピンが全部立った 3 投目', () => {
    expect(nextRoll(tenth(7, 3))).toEqual({ done: false, frame: 9, ball: 2, maxPins: 10 });
  });
  it('10 フレーム目がオープンなら終わり', () => {
    expect(nextRoll(tenth(3, 4))).toEqual({ done: true });
  });
  it('パーフェクトは終わり', () => {
    expect(nextRoll(Array(12).fill(10))).toEqual({ done: true });
  });
  it('3 投目まで投げたら終わり', () => {
    expect(nextRoll(tenth(7, 3, 5))).toEqual({ done: true });
  });
});

describe('frameMarks: 記号', () => {
  it('1〜9 フレーム目のストライクは 2 つ目の枠に X', () => {
    expect(frameMarks(0, [10])).toEqual(['', 'X']);
  });
  it('スペアは /', () => {
    expect(frameMarks(0, [7, 3])).toEqual(['7', '/']);
  });
  it('0 本は -', () => {
    expect(frameMarks(0, [0, 0])).toEqual(['-', '-']);
    expect(frameMarks(0, [0, 10])).toEqual(['-', '/']);
  });
  it('途中のフレーム', () => {
    expect(frameMarks(0, [8])).toEqual(['8', '']);
    expect(frameMarks(0, [])).toEqual(['', '']);
  });
  it('10 フレーム目は 3 つ', () => {
    expect(frameMarks(9, [10, 10, 10])).toEqual(['X', 'X', 'X']);
    expect(frameMarks(9, [10, 7, 3])).toEqual(['X', '7', '/']);
    expect(frameMarks(9, [7, 3, 10])).toEqual(['7', '/', 'X']);
    expect(frameMarks(9, [7, 3, 0])).toEqual(['7', '/', '-']);
    expect(frameMarks(9, [3, 4])).toEqual(['3', '4', '']);
    expect(frameMarks(9, [10, 0, 10])).toEqual(['X', '-', '/']);
    expect(frameMarks(9, [])).toEqual(['', '', '']);
  });
});

describe('isValidRolls: 不正な入力', () => {
  it.each([
    [[]],
    [[10, 7, 3]],
    [Array(12).fill(10)],
    [Array(21).fill(5)],
    [tenth(3, 4)],
    [tenth(10, 10, 10)],
  ])('正しい並び %j', (rolls) => {
    expect(isValidRolls(rolls)).toBe(true);
  });

  it.each([
    ['1 フレームで 11 本以上', [7, 5]],
    ['11 本', [11]],
    ['負の数', [-1]],
    ['整数でない', [1.5]],
    ['文字列', ['3']],
    ['22 投', Array(22).fill(0)],
    ['21 投（オープンの 10 フレーム目の後に投球がある）', Array(21).fill(0)],
    ['10 フレーム目の X, 7 の後に 4', tenth(10, 7, 4)],
    ['配列でない', null],
  ])('%s', (_name, rolls) => {
    expect(isValidRolls(rolls)).toBe(false);
  });
});

describe('applyRoll', () => {
  it('新しい配列を返し、元の配列は変えない', () => {
    const r = [7];
    const out = applyRoll(r, 3);
    expect(out).toEqual([7, 3]);
    expect(r).toEqual([7]);
  });
  it('残りのピンより多いと例外', () => {
    expect(() => applyRoll([7], 4)).toThrow();
  });
  it('終わったゲームに投げると例外', () => {
    expect(() => applyRoll(tenth(3, 4), 0)).toThrow();
  });
  it('整数でない値は例外', () => {
    expect(() => applyRoll([], 1.5)).toThrow();
    expect(() => applyRoll([], -1)).toThrow();
  });
});
