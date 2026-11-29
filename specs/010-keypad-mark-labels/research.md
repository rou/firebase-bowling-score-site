# Research: ストライク・スペアを、絵と名前でわかるようにする（入力パッドとスコア表）

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-30

調べたもの: `src/ui/components/keypad.js`・`scoresheet.js`、`src/ui/dom.js`（`el()`・`setChildren()`）、`src/score/bowling.js` の
`frameMarks`、`src/styles/layout.css`（`.keys`・`.fr .mk`）、`src/styles/theme.css`（`--accent`・`--accent-ink` の対比）、
画面のテスト（`input-lane`・`viewer-layout`・`offline-sync`・`edit-game`・`a11y-theme`）、`playwright.config.js` の端末。

## R901: 絵の形

- **Decision**: 2 つの絵を、24×24 の座標の SVG で描く。
  - **ストライク**: 塗った 5 つの角の星（はじけた形）。
  - **スペア**: 左下・右下・右上を角とする、塗った直角三角形（斜めの辺が `/` の向き）。手書きのスコア表でスペアの
    マスを半分塗る書き方と、`/` の向きを残す。
  どちらも塗り（`fill: currentColor`）だけで描き、線の太さに頼らない。
- **Rationale**: マスの中の大きさは 18px 前後になる（R904）。細い絵（ピンの並び・ボール）は 18px ではつぶれる。星と三角は、
  輪郭が大きく違うので、色を見なくても形で見分けられる（憲章 2.2.0 の VIII、FR-901）。三角の斜めが `/` と同じ向きなので、
  これまでの記号に慣れた人にもつながる。
- **Alternatives considered**: 倒れたピンの絵（小さいとつぶれる）、`X` と `/` を太く描いた絵（記号と変わらず、Issue の困りごとが
  残る）、絵文字（端末ごとに絵と色が違う。spec の Clarifications で採らない）。

## R902: 絵の作り方（innerHTML を使わない）

- **Decision**: 新しい `src/ui/components/mark-icon.js` に `markIcon(kind)`（`kind` は `'strike'`・`'spare'`）を作る。
  `document.createElementNS('http://www.w3.org/2000/svg', …)` で `svg` と `path` を作り、`viewBox="0 0 24 24"`、
  `aria-hidden="true"`、`focusable="false"`、`class="mark-icon"`、`data-icon=<kind>` を付ける。パスの値は定数で、
  利用者の入力を含まない。`markKind(mark)`（`'X'`→`'strike'`、`'/'`→`'spare'`、それ以外→`null`）も同じファイルに置く。
- **Rationale**: CLAUDE.md の「`innerHTML` は使わない（QR だけ例外）」。`el()` は HTML の名前空間で要素を作るので、SVG には
  `createElementNS` が要る。ページの中で描くので、通信できなくても出る（FR-912）。依存は足さない。
- **Alternatives considered**: `public/` に SVG のファイルを置いて `<img>` で読む（オフラインのキャッシュに頼る。`currentColor` が
  効かず、ダークで色を変えられない）。CSS の `mask-image`（データ URL を CSS に持つ。テストで種類を確かめにくい）。

## R903: 入力パッドの兼ねたボタン

- **Decision**: 中身を `markIcon(kind)` と `<span class="big-label">ストライク|スペア</span>` の 2 段にする（縦の flex、中央そろえ）。
  `kind` は、いまの記号の条件と同じ（`fresh || !live` ならストライク、それ以外はスペア）。`data-mark`（`X`・`/`）と
  `aria-label`（「ストライク（10 本）」「スペア（n 本）」）、`data-pins`、押せる条件は今のまま。絵は `aria-hidden`、名前の span は
  `aria-label` に隠れるので、読み上げは今と同じになる（FR-906）。
- **大きさ**: 絵は 26px（画面の低い端末では 22px）。名前はどの端末でも 12px、`white-space: nowrap`、
  `line-height: 1.1`。ボタンの左右の余白を 2px にする。
- **Rationale**: 幅 360px ではボタン 1 つの幅は約 76px（(360 − 32 − 24) ÷ 4）、iPhone SE（375px）で約 80px。「ストライク」は 5 文字で、
  16px だと約 80px になり、枠の線と余白を引くと収まらない。12px なら約 60px で、余裕を持って収まる（利用者の決定:
  崩れを避けるため、補助の文字はできるだけ小さく。checklist の CHK012）。名前はボタンの補助の表示で、
  意味は読み上げ用の名前と絵でも伝わる。憲章 2.2.0 の原則 I の「補助の文字は 12px 以上」に当たる（ボタンの中のラベル。
  `0〜9` の数字は 22px のまま）。高さは、画面の低い端末で 22 + 4 + 13 ≈ 39px の中身が、48px のボタンに収まる。
- **Alternatives considered**: 兼ねたボタンを 2 列にまたがらせる（4 列のとき 13 マスになり、パッドが 4 段に増えて低い端末で表が
  見えなくなる）。名前を「スト」に縮める（意味がわかりにくい）。

## R904: スコア表のマス

- **Decision**: `scoresheet.js` で、`frameMarks` の結果のうち `X`・`/` のマスは、文字の代わりに `markIcon` を入れる。マスの
  `span.mk` には `data-mark`（`X`・`/`・`-`・数字・空）を付ける。ストライク・スペアのマスの文字は空になる。
  絵の大きさは 18px（マスは 24×26px のまま）、色は今の `.mk.hit`（`--accent`）。マスの `aria-label` は、記号の代わりに名前で作る
  （`X`→「ストライク」、`/`→「スペア」。例: 「2 フレーム: 5 スペア、累計 35」。FR-908）。
- **Rationale**: `frameMarks`（`src/score/`）は純粋関数で、記号の決まりはそのまま正しいので変えない（憲章 III）。記号から絵への
  置き換えは画面の部品だけで行う。マスの大きさを変えないので、表の幅と横のスクロールは変わらない（FR-910・FR-913）。
  `--accent` と背景の対比はライトで 5.3〜5.9:1、ダークで 4.9〜6.7:1（theme.css の記録）で、絵の塗りにもそのまま使える。
- **Alternatives considered**: `frameMarks` に絵の種類を返させる（計算の部品が画面の都合を持つ）。

## R905: 凡例

- **Decision**: 新しい `markLegend()`（`mark-icon.js` に置く）で、`<p class="mark-legend">` に「（ストライクの絵）ストライク」
  「（スペアの絵）スペア」「- 0 本」の 3 つを並べる。文字は 16px、絵は 18px で `aria-hidden`、折り返してよい（3 つの組の間で
  折り返し、組の中では折り返さない）。閲覧の画面は、表の並び（`data-testid="sheets"`）のあとに 1 つ（レーンが複数でも 1 つ）。
  入力の画面は、スコア表のすぐ下（パッドの上）に 1 つ。表が無い（まだ始まっていない・メンバーがいない）ときは出さない。
  幹事の修正の画面には置かない（spec の Assumptions）。
- **Rationale**: FR-909。レーンごとに出すと、レーンの多い日に同じ説明が並ぶ。凡例は本文なので 16px（憲章 I）。

## R906: 画面のテストの確かめ方

- **Decision**: 兼ねたボタンは `toHaveText('X')` をやめ、`toHaveAttribute('data-mark', 'X')` と、`.big-label` の文字
  （「ストライク」「スペア」）と、`.mark-icon[data-icon=…]` で確かめる。マスは `.mk` の文字の代わりに `data-mark` の並びで確かめる
  （`viewer-layout`・`offline-sync`）。数字だけのマス（`conflict`・`realtime`）は文字のままで通る。新しい
  `tests/e2e/mark-icons.spec.js` に、ボタンの 1 投目・2 投目・10 フレーム目・押せないとき、マスの絵、凡例の数と場所、各端末で
  枠に収まること（絵・名前の `boundingBox` がボタン・マスの中、名前の高さが 1 行分、ボタンの高さ 44px 以上、ページの横のずれ 0）を足す。
  `a11y-theme` の文字の対比の確かめに、凡例とボタンの名前が入ることを確かめる（既存の仕組みが文字を持つ要素を見るので、足す確かめは要らないかを実装で見る）。
- **Rationale**: FR-914。文字の全体で確かめると、名前を足しただけで落ちる。`data-mark` は今もボタンにあり、意味を表す印として安定している。

## R907: 読み書きと依存

- **Decision**: データ・ルール・読み書きの回数は変えない（R15 の見込みは変わらない）。実行時の依存は足さない。
- **Rationale**: 画面の表示だけの変更。
