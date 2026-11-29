# Implementation Plan: ストライクの絵を手書きの記録用紙の形にし、ストライク・スペアを黒で示す

**Branch**: `011-strike-mark-black` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-strike-mark-black/spec.md`

## Summary

Issue #19 に対応する。010 で作ったストライクの絵（星）を、手書きの記録用紙の形（正方形を対角線で区切ったうちの左右の
三角を塗った、横向きの蝶ネクタイの形。外枠は描かない）に変える。スペアの絵（`/` の向きの三角）はそのまま。
スコア表のマスと凡例のストライク・スペアの印と凡例の `-` を、強調の色（赤）から、その場所の文字の色（`--ink`。ライトでは黒）に変える。
入力パッドの兼ねたボタンは、赤い背景をやめ、0〜9 のボタンと同じ見た目にする（spec の Clarifications）。

- 絵は `src/ui/components/mark-icon.js` の `PATHS.strike` を、2 つの三角のパスに替えるだけ（R1001）。`markIcon()` の作り方と属性は変えない。
- 色は `src/styles/layout.css` の 3 か所（`.fr .mk.hit`、凡例の絵と `-`、`.keys button.big`）だけを直す（R1002・R1003）。
- 画面のテストに、形（塗りの中の点・外の点）と色（文字の色と同じ）の確かめを足す（R1004）。

## Technical Context

**Language/Version**: JavaScript（ES Modules、素の DOM）、CSS

**Primary Dependencies**: 変えない（実行時は `firebase` と `qrcode-generator` だけ）。新しい依存は入れない

**Storage**: 変えない。[data-model.md](./data-model.md) は画面の値の形だけ

**Testing**:
- unit: 足さない（unit は `environment: 'node'` で DOM が無い。`markKind` の既存のテストはそのまま通す）。形は e2e で確かめる
- e2e: `tests/e2e/mark-icons.spec.js` に、形の確かめ（`SVGGeometryElement.isPointInFill`。R1004）と色の確かめ（ライト・ダーク）を足す。既存の対比（3:1）と収まりのテストはそのまま通す
- 既存の `a11y-theme`（文字の対比）を通す

**Target Platform**: スマホとタブレットのブラウザ（画面のテストの 5 つの端末）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 変えない

**Constraints**: マスの絵は 18px、ボタンの絵は 26px（画面の低い端末 22px）のまま。タップ領域 44px 以上。`innerHTML` は使わない

**Scale/Scope**: 部品 1 つ（`mark-icon.js` のパスの定数）、CSS 1 つ（`layout.css`）、テスト 1〜2 つ、コメント（`theme.css` の対比の記録）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 合格 | 大きさを変えない。タップ領域は変えない（48px 以上） |
| II. 投球記録が唯一の正 | 合格 | 保存するデータを変えない |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。形と色の確かめを先に書き、失敗を確かめてから直す |
| IV. オフラインに強く | 合格 | 絵はページの中で描く（FR-1007） |
| V. シンプルさ | 合格 | 依存を足さない。定数と CSS だけ |
| VI. 無料枠で運用 | 合格 | 読み書きの回数は変わらない |
| VII. 安全性 | 合格 | ルールを変えない。パスは定数で、利用者の入力を含まない |
| VIII. 日本語 UI とテーマ | 合格 | ストライクとスペアは色が同じになっても形で見分けられる（R1001）。色は `--ink` で、ライト 18.3:1・ダーク 15.7:1（theme.css）。兼ねたボタンは 0〜9 と同じ `--ink` / `--panel` |
| 開発ワークフロー | 合格 | specify → clarify → plan → tasks の順 |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す。360px と 768px、ライトとダーク |

違反は無い。Phase 1 のあとに見直しても同じ。

## Project Structure

### Documentation (this feature)

```text
specs/011-strike-mark-black/
├── plan.md              # この計画
├── research.md          # R1001〜R1005
├── data-model.md        # 絵の形と色の対応
├── quickstart.md        # 確かめ方
├── contracts/
│   └── mark-icons.md    # 010 の契約からの変更点（M4・M5）
├── checklists/
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
src/ui/components/mark-icon.js    # PATHS.strike を 2 つの三角に（コメントの「星」も直す）
src/styles/layout.css             # .fr .mk.hit・凡例の絵と - を --ink に、.keys button.big の赤い背景をやめる
src/styles/theme.css              # 対比の記録のコメント（accent-ink / accent の「強調ボタンの文字」）を直す
tests/e2e/mark-icons.spec.js      # 形と色の確かめを足す
CLAUDE.md                         # 「ストライク・スペアの絵」の行の補足（星 → 記録用紙の形）があれば直す
```

**Structure Decision**: `src/score/`、データ、ルール、ビルド、`keypad.js`・`scoresheet.js` の組み立て、`prototype/bowling.html` には触らない。
010 の spec・research は過去の記録として変えない（この計画と research.md が上書きの理由を持つ）。

## Complexity Tracking

違反は無いので記入しない。
