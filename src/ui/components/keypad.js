// 入力パッド（FR-011〜013）。0〜9、X と / をまとめたボタン、1 つ戻す。
// 押せないボタンは disabled にする。X は 10 本、/ は残りのピン数として記録する。
// まとめたボタンは、絵と名前の 2 段で出す（010 の FR-902〜FR-906、data-model.md の 2）。押せないときはストライクにそろえる。
// 入力画面では createKeypad で 1 回だけ作り、描き直しでは update() で今の状態を書く（013、Issue #23）。
import { el } from '../dom.js';
import { markIcon, setMarkKind, MARK_NAMES } from './mark-icon.js';

/**
 * 入力パッドの今の状態（013 の contracts/keypad.md）。DOM に頼らない純粋な関数で、前の結果に頼らない。
 * @param {{ next: {done: boolean, maxPins?: number} | null, canUndo?: boolean, disabled?: boolean }} p
 */
export function keypadState({ next, canUndo = false, disabled = false }) {
  const live = !disabled && !!next && !next.done;
  const max = live ? next.maxPins : 0;
  const fresh = live && max === 10;
  // ピンが残っているときは、残りの本数以上の数字は押せない（残りを全部倒したら / で入力する）
  const digits = Array.from({ length: 10 }, (_, v) => ({ pins: v, disabled: !(live && (fresh || v < max)) }));
  // 押せないときはストライクにそろえる（010 の data-model.md の 2）
  const strike = fresh || !live;
  const big = strike
    ? { kind: 'strike', pins: 10, mark: 'X', disabled: !live, label: 'ストライク（10 本）' }
    : { kind: 'spare', pins: max, mark: '/', disabled: !live, label: `スペア（${max} 本）` };
  return { digits, big, undo: { disabled: !canUndo || disabled } };
}

/**
 * 入力パッドを 1 回だけ作り、描き直しでは update() で今の状態を今の要素に書く（013 の R1201・R1202）。
 * 押している途中のボタンが置き換わると click が出ないので、ボタンとその中の要素は足し引き・置き換えしない。
 * @param {{ onPins: (pins: number) => void, onUndo?: () => void }} p
 * @returns {{ el: HTMLElement, update: (p: { next: {done: boolean, maxPins?: number} | null, canUndo?: boolean, disabled?: boolean }) => void }}
 */
export function createKeypad({ onPins, onUndo }) {
  const digits = [];
  for (let v = 0; v <= 9; v++) {
    digits.push(el('button', {
      type: 'button', 'data-pins': v, disabled: true, 'aria-label': `${v} 本`,
      onclick: () => onPins(v),
    }, v === 0 ? '0 (-)' : String(v)));
  }
  // まとめたボタンは、絵と名前の 2 段で出す（010 の FR-902〜FR-906）。記録する本数は最後の update() のもの（R1204）
  let bigPins = 10;
  const icon = markIcon('strike');
  const label = el('span', { class: 'big-label', 'data-aux-text': '' }, MARK_NAMES.strike);
  const big = el('button', {
    type: 'button', class: 'big', disabled: true,
    onclick: () => onPins(bigPins),
  }, icon, label);
  const undo = el('button', {
    type: 'button', class: 'undo', 'data-undo': '1', disabled: true,
    onclick: () => onUndo?.(),
  }, '1 つ戻す');
  const root = el('div', { class: 'keys', role: 'group', 'aria-label': '倒したピンの数' }, digits, big, undo);

  const update = (p) => {
    const s = keypadState(p);
    s.digits.forEach((d, v) => { digits[v].disabled = d.disabled; });
    bigPins = s.big.pins;
    big.disabled = s.big.disabled;
    big.setAttribute('data-pins', String(s.big.pins));
    big.setAttribute('data-mark', s.big.mark);
    big.setAttribute('aria-label', s.big.label);
    setMarkKind(icon, s.big.kind);
    if (label.textContent !== MARK_NAMES[s.big.kind]) label.textContent = MARK_NAMES[s.big.kind];
    undo.disabled = s.undo.disabled;
  };
  update({ next: null });
  return { el: root, update };
}

/**
 * 作り直す形の入力パッド（幹事の修正の画面で使う。013 の R1205）。
 * @param {{
 *   next: {done: boolean, maxPins?: number} | null,
 *   onPins: (pins: number) => void,
 *   onUndo?: () => void,
 *   canUndo?: boolean,
 *   disabled?: boolean,
 * }} p
 */
export function keypad(p) {
  const k = createKeypad(p);
  k.update(p);
  return k.el;
}
