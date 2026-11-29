# Implementation Plan: 匿名認証の設定の誤りでやり直し続けず、理由を伝える

**Branch**: `005-auth-config-error` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-auth-config-error/spec.md`（GitHub Issue #4）

## Summary

本番で匿名認証が 400 で失敗し、`src/firebase.js` の `trySignIn()` が理由を問わずやり直し続ける不具合を直す。
失敗をエラーのコードで「設定の誤り」「一時的な失敗」「分からない失敗」に分け（research.md の R401・R402）、設定の誤りでは
やり直さず、どの画面にもある状態の帯に日本語の短い文・「読み込み直す」・「詳しく」（確かめる所とコード）を出す。
幹事の操作は、設定の誤りなら 10 秒待たずに理由を返す（R405）。分ける処理と状態は Firebase に依存しない純粋なモジュールにし、
テストを先に書く（R403）。README に Firebase の準備の注意と「識別に失敗したとき」を足す。本番の原因は、利用者の確かめで
「Authentication を始めていない」と分かっており、直すのは手作業のタスクで行う（R408）。

## Technical Context

**Language/Version**: 001 と同じ。JavaScript（ES2022、ES Modules）、HTML、CSS

**Primary Dependencies**: 001 と同じ（`firebase` 13.4.0）。新しい依存は入れない

**Storage**: 変更なし（[data-model.md](./data-model.md)。識別の状態はメモリの中だけ）

**Testing**:
- `tests/unit/auth-errors.test.js`・`tests/unit/auth-status.test.js`（Vitest、偽のタイマー）
- `tests/e2e/auth-config-error.spec.js`（Playwright。識別の要求を `page.route` で横取りする。R407）
- 001〜003 のテスト（unit・rules・e2e）がすべて通ること

**Target Platform**: 001 と同じ

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: 設定の誤りの文は 5 秒以内（SC-401）、幹事の操作の理由は 1 秒以内（SC-403）

**Constraints**: 通信できないときのふるまい（001 の FR-028〜FR-030、002）を変えない。保存済みの識別がある端末に影響しない

**Scale/Scope**: 新しいファイル 2 つ（`src/data/auth-errors.js`、`src/data/auth-status.js`）と、`src/firebase.js`、
`src/data/admin-ops.js`、`src/ui/components/status-bar.js`、`src/styles/layout.css`、`README.md` の変更

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | ✅ | 帯に足す文は折り返し、ボタンと「詳しく」は 44px 以上。幅 360px のテストに含める |
| II. 投球記録が唯一の正 | ✅ | データの形を変えない |
| III. スコア計算は純粋関数・テストファースト | ✅ | `src/score/` は触らない。新しいモジュールも純粋にし、テストを先に書く |
| IV. オフラインに強く | ✅ | 通信できないときは、これまでどおりやり直す（FR-403）。設定の誤りの間も投球は送信待ちに貯める（FR-407）。送れない理由を画面に出すので、「同期がまだかを表示する」に沿う |
| V. シンプルさ | ✅ | 依存を足さない。`<details>` で「詳しく」を作る。モジュールは 2 つで小さい |
| VI. 無料枠で運用 | ✅ | Firestore の読み書きは増えない。R15 の見込みはそのまま（R409）。匿名ログインは無料 |
| VII. 安全性 | ✅ | 認証の必須もルールも変えない。画面に設定の値（API キー）を出さない（FR-405）。本番の ID や値をリポジトリに書かない（R408） |
| VIII. 日本語 UI とテーマ | ✅ | 文言は日本語。記号（⚠）と文字で伝える。既存の帯の色を使うので、両テーマのコントラストは 001 のまま |

Phase 1 の設計のあとで見直しても、違反は無い。

## Project Structure

### Documentation (this feature)

```text
specs/005-auth-config-error/
├── spec.md
├── plan.md              # このファイル
├── research.md          # R401〜R410
├── data-model.md        # 識別の状態（Firestore は変更なし）
├── quickstart.md
├── contracts/
│   ├── auth-status-module.md
│   └── ui-auth-error.md
├── checklists/
├── loop-log.md
└── tasks.md             # /speckit-tasks が作る
```

### Source Code (repository root)

```text
src/
├── firebase.js                    # 変更: trySignIn が authStatus に結果を渡し、やり直しの時期を受け取る。authStatus を出す
├── data/
│   ├── auth-errors.js             # 新規: classifyAuthError、authErrorHint（純粋）
│   ├── auth-status.js             # 新規: createAuthStatus（純粋。状態、間隔、購読、waitForAuth）
│   └── admin-ops.js               # 変更: connected() が waitForAuth を使う。friendlyError・isConnectionError
├── ui/components/status-bar.js    # 変更: 識別の失敗の文、「読み込み直す」、「詳しく」
└── styles/layout.css              # 変更: 帯の折り返しと、details・summary のタップ領域

tests/
├── unit/auth-errors.test.js       # 新規
├── unit/auth-status.test.js       # 新規
└── e2e/auth-config-error.spec.js  # 新規

README.md                          # 変更: 「自分の Firebase プロジェクトで動かす」に手順と「識別に失敗したとき」
```

**Structure Decision**: 001 の構成のまま。Firebase に触れるのは `src/firebase.js` と `src/data/` だけという決まり
（`src/firebase.js` の冒頭）を守る。新しいモジュールは Firebase に触れないが、データの層の決まりなので `src/data/` に置く。

## Complexity Tracking

憲章の違反は無い。
