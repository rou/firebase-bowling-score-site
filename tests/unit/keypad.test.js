// 013（Issue #23）: 入力パッドの状態の計算（contracts/keypad.md の keypadState）。DOM に頼らない部分だけを確かめる。
// 描き直しのたびに、前の状態に頼らず今の状態だけから決まること（FR-1203）。
import { describe, it, expect } from 'vitest';
import { keypadState } from '../../src/ui/components/keypad.js';

const enabledDigits = (s) => s.digits.filter((d) => !d.disabled).map((d) => d.pins);

describe('keypadState', () => {
  it('1 投目（残り 10 本）は 0〜9 がすべて押せ、まとめたボタンはストライク', () => {
    const s = keypadState({ next: { done: false, maxPins: 10 } });
    expect(s.digits.map((d) => d.pins)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(enabledDigits(s)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(s.big).toEqual({ kind: 'strike', pins: 10, mark: 'X', disabled: false, label: 'ストライク（10 本）' });
  });

  it('残り 3 本は 0〜2 だけ押せ、まとめたボタンはスペア（3 本）', () => {
    const s = keypadState({ next: { done: false, maxPins: 3 } });
    expect(enabledDigits(s)).toEqual([0, 1, 2]);
    expect(s.big).toEqual({ kind: 'spare', pins: 3, mark: '/', disabled: false, label: 'スペア（3 本）' });
  });

  it('人がいない・終わった・期限切れでは入力のボタンがすべて押せず、まとめたボタンはストライクの形', () => {
    for (const p of [{ next: null }, { next: { done: true } }, { next: { done: false, maxPins: 3 }, disabled: true }]) {
      const s = keypadState(p);
      expect(enabledDigits(s)).toEqual([]);
      expect(s.big).toEqual({ kind: 'strike', pins: 10, mark: 'X', disabled: true, label: 'ストライク（10 本）' });
    }
  });

  it('「1 つ戻す」は、取り消せる投球があり、期限内のときだけ押せる', () => {
    const next = { done: false, maxPins: 10 };
    expect(keypadState({ next }).undo.disabled).toBe(true);
    expect(keypadState({ next, canUndo: true }).undo.disabled).toBe(false);
    expect(keypadState({ next, canUndo: true, disabled: true }).undo.disabled).toBe(true);
    // ゲームが終わっていても、取り消せる投球があれば押せる（今の keypad() と同じ）
    expect(keypadState({ next: null, canUndo: true }).undo.disabled).toBe(false);
  });

  it('前の結果に頼らない: スペアのあとに 1 投目で呼ぶと、ストライクとすべて押せる形に戻る', () => {
    keypadState({ next: { done: false, maxPins: 3 } });
    const s = keypadState({ next: { done: false, maxPins: 10 } });
    expect(enabledDigits(s)).toHaveLength(10);
    expect(s.big.kind).toBe('strike');
    expect(s.big.pins).toBe(10);
  });
});
