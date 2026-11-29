# Contract: 子の整え方と中身の入れ替え（`src/ui/dom.js`）

**Feature**: [spec.md](../spec.md)（FR-803・FR-804） | research.md の R802・R803

## `childList(children) → Array<Node | string>`

| 入力の子 | 出力 |
|---|---|
| `null`・`undefined`・`false` | 飛ばす（出力に入らない） |
| 配列 | 中を同じ決まりで整え、その場に順に入れる（入れ子も同じ） |
| オブジェクト（要素） | そのまま |
| それ以外（文字・数・`true`） | `String(c)`（`0` → `"0"`、`''` → `''`、`true` → `"true"`） |

- 並びの順は、入力の順のまま。
- DOM に頼らない（`document`・`Node` を使わない）。

## `setChildren(node, ...children) → void`

- `node.replaceChildren(...childList(children))` と同じ。渡すのは画面の欄など数個の子で、名簿の行のような長い並びは `el()` の子として渡す。前の中身はすべて消え、整えた並びに入れ替わる。
- 文字は DOM が `Text` として入れる（HTML として解釈しない）。
- 子が無い（またはすべて飛ばされた）ときは、中身が空になる。

## `el(tag, attrs, ...children)`

- 属性の扱いは変えない。子は `childList(children)` の順に 1 つずつ `node.append(c)` で入れる（これまでの `append()` と同じ結果。
  子が多くても、引数の数の上限にかからない。PR #17 のレビュー）。

## 使う所（FR-804）

- 要素の中身を入れ替えるときは、`replaceChildren` を直接呼ばず、`setChildren` を使う。対象: `src/ui/views/` の各画面、
  `src/ui/components/status-bar.js`、`src/main.js` のフッター。
- 引数の無い `replaceChildren()`（空にするだけ）と、1 つの要素を渡す `append`・`prepend`・`replaceWith` は対象の外（R803）。
- 確かめ方: `grep -rn "replaceChildren(" src` の結果が、`src/ui/dom.js` の `setChildren` の中と、`src/router.js` の引数の無い 1 か所だけになる（SC-804）。
