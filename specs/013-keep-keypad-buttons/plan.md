# Implementation Plan: 入力パッドのボタンを押している途中に描き直されても、入力を失わない

**Branch**: `013-keep-keypad-buttons` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-keep-keypad-buttons/spec.md`

## Summary

Issue #23 に対応する。入力画面（`src/ui/views/input.js`）の `render` は、store の更新のたびに `setChildren(body, …)` で画面全体を
作り直すので、入力パッドのボタンを押してから離すまでの間に描き直しが入ると、押したボタンが消え、`click` が出ず、投球が記録されない。

- 入力画面のレーンの表示の骨組みを 1 回だけ作り、描き直しでは枠の中身だけを入れ替える。入力パッド（`.pad`）とボタンは、レーンの表示の間は
  DOM から外さない（R1201）。
- 入力パッドを「作る」（`createKeypad`）と「今の状態に合わせる」（`update`）に分ける。状態の計算は純粋な関数 `keypadState` にし、
  ユニットテストを先に書く（R1202）。今の `keypad()` は残し、幹事の修正の画面はそのまま（R1205）。
- まとめたボタンの絵は、要素を替えずに種類だけを替える（`setMarkKind`。R1203）。
- 記録する値は、離した時点の状態で決める（今のまま。R1204）。
- 押してから離すまでの間に必ず `store.refresh()` を入れる画面のテストを足し、直す前に落ちることを確かめる（R1206）。retries は足さない。

## Technical Context

**Language/Version**: JavaScript（ES Modules、素の DOM）

**Primary Dependencies**: 変えない（実行時は `firebase` と `qrcode-generator` だけ）。新しい依存は入れない

**Storage**: 変えない。[data-model.md](./data-model.md)

**Testing**:
- unit: `tests/unit/keypad.test.js` を足す（`keypadState`。前の状態が残らないこと。FR-1203）。先に書いて、失敗を確かめる
- e2e: `tests/e2e/keypad-redraw.spec.js` を足す（FR-1207。R1206）。直す前のコードで落ちることを確かめる
- 繰り返し: `input-lane` と `keypad-redraw` を 3 端末 × 72 回（SC-1203。quickstart.md）
- 既存の `input-lane`・`mark-icons`・`rapid-input`・`conflict`・`realtime`・`offline-sync`・`connection-wait`・`auth-config-error`・`edit-game`・`no-null-text` をそのまま通す

**Target Platform**: スマホとタブレットのブラウザ（画面のテストの 5 つの端末）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 変えない。描き直しで作る要素は今より減る

**Constraints**: UI フレームワークを使わない（憲章 V）。`setChildren()` と `el()` の決まり、`markIcon()` の決まり（`createElementNS`、`innerHTML` を使わない）を守る

**Scale/Scope**: `keypad.js`（`keypadState`・`createKeypad`）、`mark-icon.js`（`setMarkKind`）、`input.js`（骨組みと枠）、ユニットテスト 1 つ、画面のテスト 1 つ、記録（`CLAUDE.md`）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | 合格 | 見た目、タップ領域（44px 以上）、文字の大きさを変えない（FR-1205） |
| II. 投球記録が唯一の正 | 合格 | 保存するのは `rolls` だけのまま。点数は表示のたびに計算する |
| III. スコア計算は純粋関数・テストファースト | 合格 | `src/score/` を変えない。`keypadState` のユニットテストと画面のテストを先に書き、失敗を確かめてから直す |
| IV. オフラインに強く | 合格 | 押した投球が消える不具合を直す（考え方に沿う）。書き込み・送信待ちリストは変えない |
| V. シンプルさ | 合格 | 依存を足さない。素の DOM の要素を使い回すだけ |
| VI. 無料枠で運用 | 合格 | 読み書きの回数は変わらない（R1208） |
| VII. 安全性 | 合格 | ルールを変えない。`innerHTML` を使わない |
| VIII. 日本語 UI とテーマ | 合格 | 文言、ライト・ダーク、形で見分ける印を変えない |
| 開発ワークフロー | 合格 | specify → clarify → plan → tasks の順 |
| 品質ゲート（マージ前） | 合格 | `test:unit`・`test:rules`・`test:e2e` を通す |

違反は無い。Phase 1 のあとに見直しても同じ。

## Project Structure

### Documentation (this feature)

```text
specs/013-keep-keypad-buttons/
├── plan.md              # この計画
├── research.md          # R1201〜R1208
├── data-model.md        # 保存するデータは変えない。入力パッドの状態（画面の中だけ）
├── quickstart.md        # 確かめ方
├── contracts/
│   └── keypad.md        # keypadState・createKeypad・setMarkKind と、入力画面の骨組み
├── checklists/
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
src/ui/components/keypad.js      # keypadState（純粋）、createKeypad（作る・update）、keypad（今の形で残す）
src/ui/components/mark-icon.js   # setMarkKind（絵の種類を要素を替えずに替える）。markIcon はこれを使う
src/ui/views/input.js            # レーンの表示の骨組みを 1 回だけ作り、枠の中身だけを入れ替える。keypad.update
tests/unit/keypad.test.js        # keypadState のテスト
tests/e2e/keypad-redraw.spec.js  # 押してから離すまでの間に描き直しを入れるテスト
CLAUDE.md                        # 実装で気をつけること（入力パッドを作り直さない）と、現在の状態
```

**Structure Decision**: `src/score/`、`src/data/`、`admin-correction.js`（`keypad()` のまま）、`scoresheet.js`、`ranking-view.js`、`page.js`、
ルール、CSS、`playwright.config.js`（retries を足さない）、`prototype/bowling.html` には触らない。

## Complexity Tracking

違反は無いので記入しない。
