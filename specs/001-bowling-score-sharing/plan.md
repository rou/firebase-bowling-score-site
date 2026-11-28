# Implementation Plan: ボウリングスコア共有アプリ

**Branch**: `001-bowling-score-sharing` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-bowling-score-sharing/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

複数家族（10 人前後）のボウリングのスコアを、スマホとタブレットで入力・共有する Web アプリを作る。

- **保存**: 投球ごとのピン数（`rolls`）だけを Firestore に保存する。
- **計算**: 点数とランキングは、端末側の純粋関数で毎回計算する。
- **書き込み**: すべて `runTransaction` で行う。オフライン中の入力は端末内の送信待ちリストに貯め、
  通信が戻ったら自動で送る（[research.md](research.md) の R1・R2）。
- **表示**: `onSnapshot` でスコアを監視し、ほかのレーンの入力を数秒以内に反映する。
- **構成**: 素の JavaScript と ES Modules で書き、Vite でビルドして Firebase Hosting に置く。
  無料の Spark プランの範囲で動かす。

## Technical Context

**Language/Version**: JavaScript（ES2022、ES Modules）、HTML、CSS。Node.js v26.4.0（開発用）

**Primary Dependencies**:
- 実行時: `firebase`（JS SDK のモジュール版）、`qrcode-generator`（QR コード、R9）
- 開発時: `vite`、`vitest`、`@firebase/rules-unit-testing`、`firebase-tools`、`@playwright/test`
- バージョンは、入れるときの最新の安定版にする

**Storage**:
- サーバー: Cloud Firestore（オフラインキャッシュは `persistentLocalCache`）
- 端末内: `localStorage`（送信待ちリスト、「1 つ戻す」の履歴、最後に書いた rolls）

**Testing**:
- スコア計算: Vitest（`tests/unit`）
- セキュリティルール: Firebase Emulator と `@firebase/rules-unit-testing`（`tests/rules`）
- 画面: Playwright（`tests/e2e`）。iPhone SE、iPad 縦、iPad 横の 3 つの画面サイズに加え、幅 360px でも確かめる

**Target Platform**: 最新の iOS Safari と Android Chrome を最優先し、デスクトップのブラウザでも動かす。Firebase Hosting に置く

**Project Type**: 1 つの Web アプリ（静的な SPA と、Firestore・匿名認証）

**Performance Goals**:
- ほかの端末への反映: 5 秒以内（SC-005）
- 1 投の入力: 1 タップ（SC-003）
- QR コードを読み取ってからスコア表が見えるまで: 30 秒以内（SC-004）

**Constraints**:
- オフラインでも入力でき、通信が戻ったら自動で同期する（FR-028/029）
- 無料の Spark プランの範囲で動かす（R15 の見込み: 1 イベント日で読み取り約 35,000 回、書き込み約 700 回）
- UI フレームワークは使わない
- 幅 360px で、ページ全体が横にずれない

**Scale/Scope**: 1 イベントあたりメンバー 20 人以下、レーン 5 本以下、ゲーム 10 回以下、閲覧する端末 30 台以下。画面は 5 つ（トップ、参加、閲覧、入力、幹事）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

憲章 v2.1.1 で確かめた。

| 原則 | 判定 | 根拠 |
|---|---|---|
| I. スマホファースト | ✅ | 360px を基準にし、ページ全体の横スクロールは無し。スコア表は、名前と合計の列を固定して表の中だけで横にスクロールする（R6）。タップ領域は 44px 以上、文字は 16px 以上（ui-screens） |
| II. 投球記録が唯一の正 | ✅ | 保存するのは `rolls` と設定だけで、点数・順位は保存しない。ルールで型・長さ・範囲を、`isValidRolls` で並びを、書き込みの前と読み込みの後に確かめる（v2.1.1 の分担、R12） |
| III. 純粋関数とテストファースト | ✅ | `src/score/` は DOM・Firebase に依存しない。必須のテストケースを [contracts/score-module.md](contracts/score-module.md) に定めた。テストは Vitest で、実装より先に書く |
| IV. オフラインに強く | ✅ | 読み取りは SDK のキャッシュを使う。書き込みはトランザクションを指定されたため独自の送信待ちリストを作り、その理由を R1 に書いた。アプリ本体は Service Worker でキャッシュする（R4）。状態の帯で、オフラインかどうかと送信待ちの件数を出す |
| V. シンプルさ | ⚠️ 一部 | UI フレームワークは使わず、実行時の依存は 2 つだけ（R9 に理由）。ただし、Vite でビルドし、テストは `node:test` ではなく Vitest を使う（利用者の指定）→ Complexity Tracking |
| VI. 無料枠で運用 | ✅ | Hosting・Firestore・匿名認証だけを使い、Cloud Functions は使わない。読み書きの回数の見込みは R15（読み取りが無料枠の約 7 割） |
| VII. 安全性 | ✅ | 書き込みには匿名認証が必要。イベント ID は推測できない値にし、一覧の取得は禁止する。データの形・範囲・期限をルールで確かめる。削除は確認を挟む。ルールはエミュレータで、許可と拒否の両方をテストする（[contracts/firestore-rules.md](contracts/firestore-rules.md)） |
| VIII. 日本語 UI とテーマ | ✅ | 文言はすべて日本語。ライトとダークの両方に対応する。X と / は記号でも示し、状態の帯も文字で示す。コントラストは WCAG AA |

**ゲートの判定**: ⚠️ の 1 件（原則 V）は Complexity Tracking に理由を書いた。これで通過とする。

**設計後の再確認（Phase 1 の後）**: data-model・contracts・quickstart を作ったあとに確かめ直した。
新しい違反は無い。データ構造に足した項目（`date`、`lanes`、`scores.lane/order/handicap/updatedBy`）は、
どれも設定か書いた人の記録で、点数などの派生値ではない（原則 II に合う）。

## Project Structure

### Documentation (this feature)

```text
specs/001-bowling-score-sharing/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── score-module.md
│   ├── firestore-rules.md
│   └── ui-screens.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
index.html                    # 唯一の HTML（ハッシュで画面を切り替える）
src/
├── main.js                   # 起動、ルーティング、Service Worker の登録
├── router.js                 # #/e/{id}/... を画面に割り当てる
├── firebase.js               # 初期化、persistentLocalCache、匿名認証
├── score/                    # 純粋関数（憲章 III）
│   ├── bowling.js            # nextRoll, analyze, frameMarks, isValidRolls, applyRoll
│   ├── ranking.js            # rankPlayers, rankFamilies, rankFamiliesOverall
│   ├── order.js              # nextPlayerInLane
│   └── edit.js               # replaceFrame（投球の修正）
├── data/
│   ├── event-store.js        # event・players・scores の onSnapshot と、メモリ上の状態
│   ├── selectors.js          # 状態から画面で使う形を取り出す（ゲームごとの一覧、期限切れなど）
│   ├── session.js            # イベントごとに、監視・送信待ちリスト・履歴・上書きの検出をまとめる
│   ├── firestore-sender.js   # 送信待ちの操作を runTransaction で送る（outbox.js は Firebase に依存しない）
│   ├── outbox.js             # 送信待ちリストと、runTransaction での送信（R1・R2）
│   ├── history.js            # 「1 つ戻す」の履歴（R3）
│   ├── conflicts.js          # 上書きの検出と通知（R2）
│   ├── admin-ops.js          # イベント作成、メンバー・レーン・ゲームの編集（トランザクション）
│   └── event-helpers.js      # computeWritableUntil, buildGameScores（純粋関数）
├── ui/
│   ├── dom.js                # 要素を作る小さなヘルパー（el）と確認のダイアログ
│   ├── views/                # top.js, share.js, viewer.js, input.js, admin.js, admin-correction.js（投球の修正）
│   └── components/           # scoresheet.js, keypad.js, ranking-view.js, status-bar.js, toast.js, qr.js, page.js（見出しと共通部品）
└── styles/
    ├── base.css              # 文字、余白、タップ領域
    ├── theme.css             # light-dark() によるライトとダークの配色
    └── layout.css            # スコア表の固定の列、タブレットの 2 列
public/
└── sw.js                     # Service Worker（ファイルの一覧はビルド時に埋め込む、R4）
firestore.rules
firestore.indexes.json
firebase.json                 # hosting（dist）、firestore、emulators
.firebaserc
vite.config.js                # ビルドの設定と、sw.js にファイルの一覧を書き込むプラグイン
vitest.config.js              # unit と rules の 2 つのプロジェクト
playwright.config.js          # iphone-se, ipad-portrait, ipad-landscape
package.json
tests/
├── unit/                     # bowling, ranking, order, edit-rolls, event-helpers, outbox, history, conflicts
├── rules/                    # firestore.rules.test.js
└── e2e/                      # fixtures.js（Emulator にデータを入れる）と、create-event, input-lane, viewer-layout, realtime, ranking, offline-sync, conflict, edit-game, a11y-theme
prototype/
└── bowling.html              # 参考の試作版（変更しない）
```

**Structure Decision**: 1 つの Web アプリとして、リポジトリの直下に置く。

- **バックエンド**: 持たない。Firestore とセキュリティルールがその役割を担う。
- **`src/score/`**: 純粋関数だけを置き、`src/data/` と `src/ui/` から呼ぶ（依存の向きは一方通行）。
- **`src/data/`**: Firebase に触れるのはここだけにして、画面のコードからは隠す。

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 憲章 V: ビルド工程なしの方針（SHOULD）から外れ、Vite を使う | 利用者の指定。Firebase の npm パッケージを、使う部分だけ小さくまとめられる。sw.js に入れるファイルの一覧を自動で作れる | CDN から ES Modules を読み込むビルドなしの方法は、オフラインのキャッシュの対象が外部の URL になり、管理しにくい |
| 憲章 V: テストに `node:test`（SHOULD）ではなく Vitest を使う | 利用者の指定。Vite と設定を共有でき、ルールのテストも同じ道具で書ける | `node:test` だけでは、ルールのテストと画面のテストで別の仕組みが必要になる |
| 憲章 IV: SDK のオフラインキャッシュに加えて、独自の送信待ちリストを作る | 利用者が書き込みに `runTransaction` を指定した。トランザクションはオフラインでは使えず、SDK のキューにも入らない（R1） | `setDoc` で SDK のキューに任せる方法が一番単純で、plan の段階で勧めた。だが利用者は「常に runTransaction」を選んだ |
