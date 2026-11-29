# Implementation Plan: ストライク・スペアを、絵と名前でわかるようにする（入力パッドとスコア表）

**Branch**: `010-keypad-mark-labels` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-keypad-mark-labels/spec.md`

## Summary

Issue #12 に対応する。入力パッドのストライクとスペアを兼ねたボタンと、スコア表のストライク・スペアのマスを、
`X`・`/` の文字から、形で見分けられる 2 つの絵（ストライクは星、スペアは `/` の向きの三角。R901）に変える。
ボタンには絵の下に名前（「ストライク」「スペア」）を出し、閲覧と入力のスコア表の下に凡例を 1 つ置く。

- 絵は新しい `src/ui/components/mark-icon.js` が `createElementNS` で描く（`innerHTML` を使わない。R902）。
- 記号を決める `frameMarks`（`src/score/`）は変えず、画面の部品で記号を絵に置き換える（R904）。
- ボタンの押せる条件・記録する本数・キーボードの入力は変えない。押せないときの印と読み上げは「ストライク」にそろえる（data-model.md の 2）。
- 画面のテストは、文字の全体ではなく `data-mark` と名前と絵の種類で確かめるように直し、新しいテストを足す（R906）。

前提として、憲章を 2.2.0 に改めた（原則 VIII に「形で見分けられる絵」を認めた。spec の Clarifications）。

## Technical Context

**Language/Version**: JavaScript（ES Modules、素の DOM）、CSS

**Primary Dependencies**: 変えない（実行時は `firebase` と `qrcode-generator` だけ）。新しい依存は入れない

**Storage**: 変えない（Firestore の `rolls`、localStorage）。[data-model.md](./data-model.md) は画面の値の形だけ

**Testing**:
- unit: `tests/unit/mark-icon.test.js`（`markKind` の表。DOM に頼らない部分）
- e2e: 新しい `tests/e2e/mark-icons.spec.js`（ボタン・マス・凡例・収まり。全端末）、確かめ方を直す
  `input-lane`・`viewer-layout`・`offline-sync`（`edit-game` は `.big` を押すだけなので変えない見込み）
- 既存の `a11y-theme`（文字の対比）を、凡例とボタンの名前が入ったまま通す

**Target Platform**: スマホとタブレットのブラウザ（画面のテストの 5 つの端末）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 変えない（絵は小さな SVG で、描き直しの重さは変わらない）

**Constraints**: 幅 360px の 4 列でボタン 1 つは約 76px（R903）。マスは 24×26px のまま。タップ領域 44px 以上。`innerHTML` は使わない

**Scale/Scope**: 新しい部品 1 つ（`mark-icon.js`）、変える部品 2 つ（`keypad.js`・`scoresheet.js`）、画面 2 つ（`viewer.js`・`input.js` に凡例）、
CSS（`layout.css`）、テスト

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 合格 | 幅 360px で収まる大きさを決めた（R903・R904）。タップ領域は変えない（48px 以上）。凡例は 16px。ボタンの中の名前は 12px（憲章 2.2.0 で認めた補助の文字。意味は絵と読み上げ用の名前でも伝わる。R903） |
| II. 投球記録が唯一の正 | 合格 | 保存するデータを変えない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。新しい `markKind` は DOM に頼らない関数にし、テストを先に書く |
| IV. オフラインに強く | 合格 | 絵はページの中で描き、読み込みが無い（FR-912） |
| V. シンプルさ | 合格 | 依存を足さない。部品 1 つと CSS |
| VI. 無料枠で運用 | 合格 | 読み書きの回数は変わらない（R15 の見込みは変わらない） |
| VII. 安全性 | 合格 | ルールを変えない。SVG は定数のパスで、利用者の入力を含まない（`innerHTML` を使わない） |
| VIII. 日本語 UI とテーマ | 合格 | 憲章 2.2.0。絵は形で見分けられ（星と三角）、ボタンと凡例には名前の文字もある。色は今の対比の組み合わせを使う（R904） |
| 開発ワークフロー | 合格 | specify → clarify → plan → tasks の順 |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す。360px と 768px、ライトとダーク |

違反は無い。Phase 1 のあとに見直しても同じ。

## Project Structure

### Documentation (this feature)

```text
specs/010-keypad-mark-labels/
├── plan.md              # この計画
├── research.md          # R901〜R907
├── data-model.md        # 記号と絵の対応、ボタンの状態、マスの形
├── quickstart.md        # 確かめ方
├── contracts/
│   └── mark-icons.md    # 部品の関数と、画面の決まり M1〜M6
├── checklists/
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
src/ui/components/mark-icon.js    # 新しい。markKind・markIcon・markLegend
src/ui/components/keypad.js       # 兼ねたボタンの中身を絵＋名前に。押せないときの印をそろえる
src/ui/components/scoresheet.js   # X・/ のマスを絵に、data-mark、読み上げを名前に
src/ui/views/viewer.js            # 表の並びのあとに凡例
src/ui/views/input.js             # 表のすぐ下に凡例
src/styles/layout.css             # .big の 2 段、.big-label、.mark-icon、.mark-legend の大きさ
tests/unit/mark-icon.test.js      # 新しい
tests/e2e/mark-icons.spec.js      # 新しい
tests/e2e/input-lane.spec.js      # 兼ねたボタンの確かめ方
tests/e2e/viewer-layout.spec.js   # マスの確かめ方
tests/e2e/offline-sync.spec.js    # マスの確かめ方
```

**Structure Decision**: `src/score/`、データ、ルール、ビルド、`prototype/bowling.html` には触らない。憲章と CLAUDE.md は clarify の段で改めた。

## Complexity Tracking

違反は無いので記入しない。
