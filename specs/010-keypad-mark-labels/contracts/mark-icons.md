# Contract: 絵の部品と、それを使う画面

**Feature**: [../spec.md](../spec.md) | 形は [../data-model.md](../data-model.md)

## `src/ui/components/mark-icon.js`

| 関数 | 入力 | 出力 | 決まり |
|---|---|---|---|
| `markKind(mark)` | 文字列 | `'strike'` \| `'spare'` \| `null` | data-model.md の 1 の表 |
| `markIcon(kind)` | `'strike'` \| `'spare'` | `SVGSVGElement` | `createElementNS` で作る。`viewBox="0 0 24 24"`、`class="mark-icon"`、`data-icon=<kind>`、`aria-hidden="true"`、`focusable="false"`。塗りは `currentColor`。`innerHTML` を使わない。ほかの値なら例外 |
| `markLegend()` | なし | `HTMLElement`（`p.mark-legend`） | 「絵＋ストライク」「絵＋スペア」「- 0 本」の 3 つの組。絵は `aria-hidden`。文字は 16px 以上 |

## 画面

| # | 場所 | 決まり | 要件 |
|---|---|---|---|
| M1 | 入力パッドの兼ねたボタン | data-model.md の 2 の表。中身は絵と `span.big-label` の 2 段 | FR-902〜FR-906 |
| M2 | スコア表のマス（閲覧・入力・幹事の修正） | data-model.md の 3。`X`・`/` は絵、ほかは文字 | FR-907・FR-908 |
| M3 | 凡例 | 閲覧は表の並びのあとに 1 つ、入力は表のすぐ下に 1 つ。表が無いときは出さない。幹事の修正には無い | FR-909 |
| M4 | 大きさ | 絵: ボタン 26px（画面の低い端末 22px）、マス・凡例 18px。名前: 12px（補助の文字。憲章 2.2.0 の I）、1 行。ボタンの高さ 44px 以上。マスは 24×26px のまま | FR-910・FR-913 |
| M5 | 色 | 絵は置かれた場所の文字の色（ボタンは `--accent-ink`、マスは `--accent`、凡例の文字は `--ink`、凡例の絵と `-` はマスと同じ `--accent`）。押せないときはほかのボタンと同じ見た目 | FR-901・FR-904・FR-911 |
| M6 | 変えないもの | `frameMarks`、キーボードの入力と説明の文、`0 (-)`、`1 つ戻す`、`prototype/bowling.html` | FR-905・FR-913 |
