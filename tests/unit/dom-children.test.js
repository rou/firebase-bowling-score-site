// 009: 子の整え方と中身の入れ替え（spec の FR-803・FR-806、contracts/dom-children.md、research.md の R804）
// DOM の依存を足さないよう、Node.js の環境のまま、要素に見立てたオブジェクトで確かめる。
import { describe, it, expect } from 'vitest';
import { childList, setChildren } from '../../src/ui/dom.js';

/** 要素に見立てたオブジェクト。replaceChildren の呼び出しを記録する */
function fakeNode() {
  const calls = [];
  return { calls, replaceChildren: (...args) => { calls.push(args); } };
}

describe('childList', () => {
  it('null・undefined・false を飛ばす', () => {
    expect(childList([null, 'a', undefined, false, 'b'])).toEqual(['a', 'b']);
  });

  it('0 と空の文字は飛ばさず、文字にする。true も文字にする', () => {
    expect(childList([0, '', true, 12])).toEqual(['0', '', 'true', '12']);
  });

  it('入れ子の配列を、入っている順に平らにする', () => {
    expect(childList(['a', ['b', [null, 'c', ['d']], 'e'], 'f'])).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('要素（オブジェクト）は同じ参照のまま入れる', () => {
    const a = { tag: 'a' };
    const b = { tag: 'b' };
    const out = childList([a, 'x', [b]]);
    expect(out).toHaveLength(3);
    expect(out[0]).toBe(a);
    expect(out[1]).toBe('x');
    expect(out[2]).toBe(b);
  });

  it('HTML のような文字も、文字のまま渡す', () => {
    expect(childList(['<b>x</b>'])).toEqual(['<b>x</b>']);
  });

  it('子が無い・すべて飛ばされるときは空の配列', () => {
    expect(childList([])).toEqual([]);
    expect(childList([null, [undefined, false], []])).toEqual([]);
  });
});

describe('setChildren', () => {
  it('整えた並びで replaceChildren を 1 回だけ呼ぶ', () => {
    const n = fakeNode();
    const sec = { tag: 'section' };
    setChildren(n, null, sec, [0, undefined, 'a'], false);
    expect(n.calls).toHaveLength(1);
    expect(n.calls[0]).toEqual([sec, '0', 'a']);
    expect(n.calls[0][0]).toBe(sec);
  });

  it('子が無い（すべて飛ばされる）ときは、引数無しで呼んで空にする', () => {
    const n = fakeNode();
    setChildren(n, null, undefined);
    expect(n.calls).toEqual([[]]);
    const m = fakeNode();
    setChildren(m);
    expect(m.calls).toEqual([[]]);
  });

  it('null の文字が入らない（Issue #11 の形）', () => {
    const n = fakeNode();
    const a = { tag: 'section' };
    setChildren(n, false ? { tag: 'p' } : null, a, null, { tag: 'lanes' });
    expect(n.calls[0]).not.toContain('null');
    expect(n.calls[0]).toHaveLength(2);
  });
});
