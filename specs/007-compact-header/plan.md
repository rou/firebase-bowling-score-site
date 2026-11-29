# Implementation Plan: 上部の表示を整理する（幹事・参加用 QR をフッターへ、ゲームの切り替えを数字だけに）

**Branch**: `007-compact-header` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-compact-header/spec.md`（GitHub Issue #13）

## Summary

スマホでスコア表と入力パッドに使える高さを増やすため、上部のナビゲーションを「スコアを見る」「入力する」の 2 つにし、
「幹事」「参加用 QR」はページの最後のフッターに、控えめな文字のリンクとして移す（今いる画面は `aria-current`・太字・「●」）。リンクの下に著作権の表示と大きめの余白を置き、閉じるまで残る通知にリンクが隠れないようにする（R609）。
フッターは `index.html` の `main` の後に置き、`main.js` の `onRoute` でルートの情報から作る（research.md の R601）。
画面に固定しないので、入力画面の `sticky` のパッドとは重ならない（R602）。ゲームの切り替えは「ゲーム:」の文字と
番号だけのボタンにし、`aria-label="ゲーム n"` を付ける（R606）。データ・ルール・依存は変えない。

## Technical Context

**Language/Version**: 001 と同じ。JavaScript（ES2022、ES Modules）、HTML、CSS

**Primary Dependencies**: 001 と同じ（`firebase`、QR コードのライブラリ）。新しい依存は入れない

**Storage**: 変更なし（[data-model.md](./data-model.md)）

**Testing**:
- 新しい `tests/e2e/compact-header.spec.js`（Playwright。R607）
- `tests/e2e/a11y-theme.spec.js` の `audit()` のタップ領域の対象に `footer a` を足す
- 既存のテスト（unit・rules・e2e）がすべて、探し方を変えずに通ること（FR-611）

**Target Platform**: 001 と同じ（スマホのブラウザ、iPad、PC）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 該当なし（Firestore の読み書きは増えない。R608）

**Constraints**: 幅 360px と iPhone SE で崩れない、タップ領域 44px 以上、文字 16px 以上、ライトとダーク（憲章 I・VIII）。
状態の帯と通知の位置を変えない（FR-605、R603）

**Scale/Scope**: `index.html`、`src/main.js`、`src/ui/components/page.js`、`src/styles/layout.css` の変更と、画面のテスト 1 つの追加・1 つの変更。
画面のファイル（`src/ui/views/*.js`）は変えない（`pageHeader` と `gameTabs` の呼び方が変わらないため）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | ✅ | 目的そのもの。上部の高さを減らす。フッターのリンクと数字のボタンは 44×44px 以上、文字 16px。幅 360px で横にずれない（a11y のテストと新しいテストで確かめる） |
| II. 投球記録が唯一の正 | ✅ | データの形を変えない |
| III. スコア計算は純粋関数・テストファースト | ✅ | `src/score/` は触らない。画面のテストを先に書き、失敗を確かめてから直す |
| IV. オフラインに強く | ✅ | フッターはルートの情報だけで作り、通信に頼らない。送信待ちリストは触らない |
| V. シンプルさ | ✅ | 依存を足さない。素の JavaScript と `el()`。フッターは 1 か所で作る（R601） |
| VI. 無料枠で運用 | ✅ | 読み書きの回数は変わらない（R608） |
| VII. 安全性 | ✅ | ルールも認証も変えない。リンクの行き先は既存の画面だけ |
| VIII. 日本語 UI とテーマ | ✅ | 文言は日本語で、既存の文言を変えない。今いる画面は太字と「●」でも示す（色だけに頼らない）。色は既存の `--mute`・`--ink` で、両テーマで 4.5:1 以上（a11y のテストで確かめる） |

Phase 1 の設計のあとで見直しても、違反は無い。

## Project Structure

### Documentation (this feature)

```text
specs/007-compact-header/
├── spec.md
├── plan.md              # このファイル
├── research.md          # R601〜R609
├── data-model.md        # 変更なし
├── quickstart.md
├── contracts/
│   └── ui-header-footer.md
├── checklists/
├── loop-log.md
└── tasks.md             # /speckit-tasks が作る
```

### Source Code (repository root)

```text
index.html                         # 変更: <main id="app"> の後に <footer id="footer" class="pagefoot"></footer>
src/
├── main.js                        # 変更: onRoute で #footer の中身を pageFooter(route) で作り直す（top・notfound は空）
├── ui/components/page.js          # 変更: pageHeader のリンクを 2 つに。pageFooter(route) を足す。gameTabs を「ゲーム:」＋番号のボタンに
└── styles/layout.css              # 変更: .pagefoot・.footlink・.seg-label・.seg-num。.seg に align-items: center
tests/e2e/
├── compact-header.spec.js         # 新規: R607 の 1〜6
└── a11y-theme.spec.js             # 変更: audit() のタップ領域の対象に footer a を足す
```

**Structure Decision**: 001 の構成のまま。新しいファイルは画面のテストだけ。`src/ui/views/` の各画面は、`pageHeader(state, current)`
と `gameTabs(...)` の呼び方が変わらないので触らない。001 の `contracts/ui-screens.md` の「全画面に共通する表示」には
上部のナビゲーションとフッターの決まりを足し、閲覧画面の「ゲームの切り替え」の書き方は、この機能の
[contracts/ui-header-footer.md](./contracts/ui-header-footer.md) で置き換える（001 の契約の 2 か所に、この契約への参照を 1 行ずつ足す）。

## Complexity Tracking

違反は無いので、記入しない。
