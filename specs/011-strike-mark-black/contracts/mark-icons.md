# Contract: 絵の部品と、それを使う画面（011 での変更点）

**Feature**: [../spec.md](../spec.md) | 形と色は [../data-model.md](../data-model.md)

010 の [contracts/mark-icons.md](../../010-keypad-mark-labels/contracts/mark-icons.md) の関数（`markKind`・`markIcon`・`markLegend`）と、
画面の決まり M1〜M3・M6 は変えない。変わるのは次だけ。

| # | 場所 | 決まり（011） | 要件 |
|---|---|---|---|
| M4' | 絵の形 | `markIcon('strike')` の `path` は data-model.md の 1 の形。大きさ（ボタン 26px・低い端末 22px、マス・凡例 18px）は変えない | FR-1001・FR-1002・FR-1006 |
| M5' | 色 | マスの絵は表の文字の色、凡例の絵と `-` は凡例の文字の色。兼ねたボタンは 0〜9 と同じ見た目（押せるとき・押せないとき）。絵と背景の対比は 3:1 以上 | FR-1003〜FR-1005 |
| M7 | 変えないもの | `data-icon`・`data-mark`・`aria-label`・名前の文字・押せる条件・記録する本数・キーボード・`prototype/bowling.html` | FR-1008 |
