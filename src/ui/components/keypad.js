// 入力パッド（FR-011〜013）。0〜9、X と / をまとめたボタン、1 つ戻す。
// 押せないボタンは disabled にする。X は 10 本、/ は残りのピン数として記録する。
import { el } from '../dom.js';

/**
 * @param {{
 *   next: {done: boolean, maxPins?: number} | null,
 *   onPins: (pins: number) => void,
 *   onUndo?: () => void,
 *   canUndo?: boolean,
 *   disabled?: boolean,
 * }} p
 */
export function keypad({ next, onPins, onUndo, canUndo = false, disabled = false }) {
  const live = !disabled && next && !next.done;
  const max = live ? next.maxPins : 0;
  const fresh = live && max === 10;
  const keys = [];
  for (let v = 0; v <= 9; v++) {
    // ピンが残っているときは、残りの本数以上の数字は押せない（残りを全部倒したら / で入力する）
    const ok = live && (fresh ? true : v < max);
    keys.push(el('button', {
      type: 'button', 'data-pins': v, disabled: !ok, 'aria-label': `${v} 本`,
      onclick: () => onPins(v),
    }, v === 0 ? '0 (-)' : String(v)));
  }
  keys.push(el('button', {
    type: 'button', class: 'big', 'data-pins': fresh ? 10 : max, 'data-mark': fresh ? 'X' : '/',
    disabled: !live, 'aria-label': fresh ? 'ストライク（10 本）' : `スペア（${max} 本）`,
    onclick: () => onPins(fresh ? 10 : max),
  }, fresh || !live ? 'X' : '/'));
  keys.push(el('button', {
    type: 'button', class: 'undo', 'data-undo': '1', disabled: !canUndo || disabled,
    onclick: () => onUndo?.(),
  }, '1 つ戻す'));
  return el('div', { class: 'keys', role: 'group', 'aria-label': '倒したピンの数' }, keys);
}
