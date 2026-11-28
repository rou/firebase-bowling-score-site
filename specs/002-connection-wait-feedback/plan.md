# Implementation Plan: 通信を待つ操作で止まったままにしない

**Branch**: `002-connection-wait-feedback`（作業は今のところ `001-bowling-score-sharing` の上で行う） | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-connection-wait-feedback/spec.md`

## Summary

通信できないとき（匿名認証が済まない、または Firestore に届かない）に、幹事の操作が終わらないまま止まる不具合を直す。
`admin-ops.js` の外向きの操作を、認証を待つ所から書き終わるまで、10 秒の上限（`withDeadline`）で包む。
上限を超えたら「通信できないため保存できませんでした」と出し、もう一度操作できるようにする。
画面には、待っているあいだの表示と、同じ操作を続けて実行させない仕組みを足す。投球の入力（送信待ちリスト）、データの形、
セキュリティルール、読み書きの回数は変えない。

## Technical Context

**Language/Version**: 001 と同じ。JavaScript（ES2022、ES Modules）、HTML、CSS。Node.js v26.4.0（開発用）

**Primary Dependencies**: 001 と同じ。新しい依存は入れない

**Storage**: 変更なし（[data-model.md](./data-model.md)）

**Testing**:
- `withDeadline`: Vitest と偽のタイマー（`tests/unit/deadline.test.js`）
- 画面: Playwright（`tests/e2e/connection-wait.spec.js`）。通信の切り方は research.md の R108
- 001 のテスト（unit・rules・e2e）がすべて通ること

**Target Platform**: 001 と同じ

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 待っている表示は 1 秒以内（SC-102、300ms たったら出す）。通信できなければ 10 秒で結果を出す（SC-101）

**Constraints**: 投球の入力の扱いを変えない（FR-108）。通信が速いときの見た目を変えない

**Scale/Scope**: 変更するのは `src/data/admin-ops.js`、`src/ui/views/top.js`、`src/ui/views/admin.js`、`src/ui/views/input.js` と、
新しい `src/data/deadline.js`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | ✅ | 新しい表示は既存の toast とフォームの文だけ。幅 360px のテストに含める |
| II. 投球記録が唯一の正 | ✅ | データの形を変えない。派生値を保存しない |
| III. スコア計算は純粋関数・テストファースト | ✅ | `src/score/` は触らない。`withDeadline` もテストを先に書く |
| IV. オフラインに強く | ✅ | 投球の入力は変えない（FR-108）。オフラインの入力中に警告をくり返さない（FR-109、R109）。通信できないときの表示を足すので、原則の「オフラインかどうかを画面に表示する」に沿う |
| V. シンプルさ | ✅ | 依存を足さない。モジュールは 1 つ（30 行ほど）。保存できなかった幹事の操作を貯める仕組みは作らない（R103） |
| VI. 無料枠で運用 | ✅ | 読み書きは増えない。R15 の見込みはそのまま（R107） |
| VII. 安全性 | ✅ | ルールと認証は変えない。削除・修正の確認も変えない |
| VIII. 日本語 UI とテーマ | ✅ | 文言は日本語。待っている表示は文字で示す。既存の toast の色を使うので、両テーマのコントラストは 001 のまま |

Phase 1 の設計のあとで見直しても、違反は無い。

## Project Structure

### Documentation (this feature)

```text
specs/002-connection-wait-feedback/
├── plan.md
├── research.md          # R101〜R111
├── data-model.md        # 変更なし、と画面の中だけの状態
├── quickstart.md
├── contracts/
│   ├── deadline-module.md
│   └── ui-feedback.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
src/
├── data/
│   ├── deadline.js        # 新規: withDeadline、ConnectionTimeoutError、CONNECTION_DEADLINE_MS
│   └── admin-ops.js       # 外向きの操作を withDeadline で包む。friendlyError が 'timeout' を扱う
└── ui/
    ├── components/game-preparer.js   # 新規: ゲームの準備をいつ試みるか（R109・R111）
    └── views/
        ├── top.js         # 「通信を待っています…」、作成のときの文
        ├── admin.js       # run(): 待つ通知、ボタンの操作の 2 回目をはじく、入力の欄の操作は最後の値を後で送る（R105a）。
        │                  #        フォームの打った値を描き直しても残す（R110）。ゲームの準備は game-preparer（R109）
        └── input.js       # ゲームの準備は game-preparer（R109）

playwright.config.js               # テスト用のポート（5174・4174）と demo の値（R111）

tests/
├── unit/deadline.test.js          # 新規
└── e2e/connection-wait.spec.js    # 新規: US1（認証が済まない、途中で切れる、通信以外の失敗）、US2（メンバーの追加、割り当て）、
                                   #       オフラインの投球の入力で警告が出ないこと（FR-108・FR-109）
```

**Structure Decision**: 001 の構成のまま。上限は Firebase に触れる `src/data/` の中に置き、画面は失敗の種類が 1 つ増えたことだけを知る。

## 001 の文書との関係

- 001 の spec・contracts は変えず、002 の文書から参照する。002 の要件は FR-101〜、SC-101〜 として番号を分けた。
- 実装が済んだら、`CLAUDE.md` の「実装で気をつけること」に「幹事の操作は `withDeadline` で包む」を一行足す。

## Complexity Tracking

違反は無い。
