# Contract: 入力パッド（`src/ui/components/keypad.js`）と絵（`mark-icon.js`）

013（Issue #23）。research.md の R1202〜R1204。

## `keypadState({ next, canUndo = false, disabled = false })` — 純粋な関数

DOM・Firebase・時刻に頼らない。ユニットテスト（`tests/unit/keypad.test.js`）で確かめる。

入力は今の `keypad()` と同じ:
- `next`: `{ done: boolean, maxPins?: number } | null`（今投げる人の次の投球。`nextRoll` の結果。人がいない・終わったなら `null`）
- `canUndo`: この端末で取り消せる投球があるか
- `disabled`: 編集期間が終わったか

返す値（ボタンごとに、今の `keypad()` が付けている属性と同じ値）:

```text
{
  digits: [{ pins: 0..9, disabled: boolean }] × 10,
  big: { kind: 'strike' | 'spare', pins: number, mark: 'X' | '/', disabled: boolean, label: string /* aria-label */ },
  undo: { disabled: boolean },
}
```

決まり（今の `keypad()` と同じ）:
- `live = !disabled && next && !next.done`、`max = live ? next.maxPins : 0`、`fresh = live && max === 10`
- 数字 `v` は `live && (fresh || v < max)` のときだけ押せる
- まとめたボタンは `fresh || !live` ならストライク（`pins: 10`、`mark: 'X'`、`label: 'ストライク（10 本）'`）、それ以外はスペア
  （`pins: max`、`mark: '/'`、`label: 'スペア（${max} 本）'`）。`disabled: !live`
- 「1 つ戻す」は `!canUndo || disabled` なら押せない
- 前の呼び出しの結果に頼らない（同じ入力なら同じ結果）

## `createKeypad({ onPins, onUndo })`

- ボタンを 1 回だけ作り、`{ el, update(p) }` を返す。`el` は今の `keypad()` と同じ形の `div.keys`（`role="group"`、`aria-label="倒したピンの数"`）。
  中のボタンの並び・クラス・文字・`data-pins`・`data-undo` は今と同じ。
- `update(p)` は `keypadState(p)` の結果を、今のボタンに書く: `disabled`、まとめたボタンの `data-pins`・`data-mark`・`aria-label`・絵の種類
  （`setMarkKind`）・名前（`MARK_NAMES[kind]`）。**ボタンと、その中の要素を足したり引いたり替えたりしない**。
- 0〜9 を押すと `onPins(v)`。まとめたボタンを押すと、最後の `update` の `big.pins` で `onPins`。「1 つ戻す」を押すと `onUndo?.()`。
- `update` を呼ぶ前のボタンは、すべて押せない形にする（作ったあと、すぐ `update` を呼ぶ）。

## `keypad(p)`（今の関数、残す）

`createKeypad(p)` を作って `update(p)` し、`el` を返す。幹事の修正の画面（`admin-correction.js`）が使う。ふるまいは今と同じ。

## `setMarkKind(svg, kind)`（`mark-icon.js` に足す）

- `markIcon(kind)` が作った絵の `data-icon` と、パスの `d` を、`kind` のものに書き換える。要素は替えない。知らない `kind` なら投げる（`markIcon` と同じ）。
- `markIcon(kind)` は、絵を作って `setMarkKind(svg, kind)` を呼ぶ。作る絵は今と同じ。

## 入力画面（`src/ui/views/input.js`）

- レーンの表示の骨組み（「レーンを変える」の行、ゲームの番号の枠、スコア表の枠、`.pad`（見出しの枠・`createKeypad` の `el`・キーボードの説明）、
  順位の枠）を、画面を開いたときに 1 回だけ作る。
- `render` は、レーンの表示のときは、骨組みが `body` の中に無ければ `setChildren(body, 骨組み)` で入れ、各枠の中身を `setChildren()` で入れ替え、
  `keypad.update(...)` を呼ぶ。骨組みがすでに入っていれば、骨組みと `.pad` を入れ替えない。
- 読み込み中・見つからない・レーンを選ぶ画面のときは、今と同じく `setChildren(body, …)` で入れ替える（入力パッドは出さない）。
- 画面に出るもの（要素の並び、属性、文字）は、今と同じにする。
