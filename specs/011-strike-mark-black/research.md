# Research: ストライクの絵を手書きの記録用紙の形にし、ストライク・スペアを黒で示す

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-30

調べたもの: `src/ui/components/mark-icon.js`（`PATHS`・`markIcon`・`markLegend`）、`keypad.js`、`scoresheet.js`、
`src/styles/layout.css`（`.fr .mk.hit`・`.mark-legend-item`・`.keys button.big`）、`src/styles/base.css`（`button:disabled`）、
`src/styles/theme.css`（`--ink`・`--panel`・`--sel` の対比）、`tests/e2e/mark-icons.spec.js`（対比 3:1・収まり）、参考の画像（mk_strike.png）、
010 の research.md（R901〜R907）。

## R1001: ストライクの絵の形

- **Decision**: `PATHS.strike` を、24×24 の座標で、左右の 2 つの三角を塗るパスにする: `M2 2 L12 12 L2 22 Z M22 2 L12 12 L22 22 Z`。
  左の三角は (2,2)・(12,12)・(2,22)、右の三角は (22,2)・(12,12)・(22,22)。真ん中の 1 点で接する。外枠と上下の三角は描かない
  （spec の Clarifications）。塗りは今と同じ `currentColor`。スペア（`M2 22 L22 22 L22 2 Z`）は変えない。
- **Rationale**: 参考の画像の形（正方形を対角線で区切り、左右を塗る）から外枠を除いたもの。余白 2 は星と同じで、18px のマスでも
  左右の三角は 1 辺 15px ほどになり、つぶれない。スペアの三角（右下半分）とは、上と左の辺の有無と、真ん中のくびれで、形で見分けられる
  （憲章 VIII、FR-1002）。
- **Alternatives considered**: 外枠の線を描く（利用者が採らなかった。マスの罫線と重なる）。真ん中を少し重ねて 1 つの面にする
  （くびれが見えにくくなり、記録用紙の形から離れる）。

## R1002: スコア表と凡例の色

- **Decision**: `layout.css` の `.fr .mk.hit { color: var(--accent); }` を消す（マスは表の文字の色 `--ink` を受け継ぐ）。
  `.mark-legend-item .mark-icon` と `.mark-legend-item .mark-legend-dash` の `color: var(--accent)` も消す（凡例の文字の色 `--ink` を受け継ぐ）。
  `.hit` の class と `data-mark` は残す（テストと意味の印。見た目の決まりだけを外す）。
- **Rationale**: 「黒」はその場所の文字の色（spec の Clarifications）。`--ink` と背景の対比はライト 18.3:1・ダーク 15.7:1、選ばれた行の
  `--sel` の上でも十分（3:1 以上。FR-1005）。数字のマスと同じ色になるので、ストライクとスペアは形だけで示す（R1001）。
- **Alternatives considered**: 新しい色の変数（`--mark`）を作る（今の文字の色と同じ値で、増やす意味が無い）。

## R1003: 入力パッドの兼ねたボタン

- **Decision**: `layout.css` の `.keys button.big { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }` を消し、
  `.keys button` の見た目（`--panel` の地、`--line` の枠、`--ink` の文字）にそろえる。2 段の並び（`display: flex` など）、絵と名前の大きさ、
  置き場所（パッドの中の順番）は変えない。押せないときは、ほかのボタンと同じ `button:disabled`（`opacity: .35`）のまま。
- **Rationale**: 利用者の決定（spec の Clarifications、FR-1004a）。押せるときの対比は 0〜9 と同じで、`a11y-theme` の確かめにそのまま入る。
  `theme.css` の対比の記録の「accent-ink / accent（強調ボタンの文字）」は `.btn-primary` で使い続けるので値は残し、コメントの例だけ直す。
- **Alternatives considered**: 黒い地に背景の色の絵（利用者が採らなかった）。

## R1004: 画面のテストの確かめ方

- **Decision**: `tests/e2e/mark-icons.spec.js` に足す:
  - **形**: 画面の `svg.mark-icon[data-icon="strike"] path` で、`isPointInFill(new DOMPoint(x, y))` が、(5,12)・(19,12) で true、
    (12,5)・(12,19) で false（星では (12,5) が塗りの中なので、今のコードで失敗する）。スペアは (19,19) が true、(5,5) が false。
    `svg.createSVGPoint()` が無い環境に備え、`DOMPoint` を使う。
  - **色**: ライトとダークのそれぞれで、スコア表のストライク・スペアのマスの絵の `fill`（`currentColor` の解決後）が、同じ表の数字のマスの
    `color` と同じ。凡例の絵と `-` の色が、凡例の文字の色と同じ。
  - **兼ねたボタン**: 押せるとき、`.big` の `background-color`・`border-color`・`color` が、押せる 0〜9 のボタン（例: `data-pins="1"`）と同じ。
  既存の対比（3:1）、収まり、各端末のテストは変えずに通す。
- **Rationale**: FR-1009・SC-1001・SC-1002。`data-icon` だけでは形が変わったことを確かめられない。パスの文字を比べると、形を少し直しただけで
  落ちるので、塗りの中・外の点で確かめる。色は値を書かず「同じ場所の文字と同じ」で確かめ、テーマの値の変更に強くする。
- **Alternatives considered**: スクリーンショットの比較（端末ごとの差で不安定になる）。

## R1005: 読み書きと依存

- **Decision**: データ・ルール・読み書きの回数は変えない（R15 の見込みは変わらない）。実行時の依存は足さない。参考の画像は取り込まない。
- **Rationale**: 画面の表示だけの変更（FR-1007・FR-1008）。
