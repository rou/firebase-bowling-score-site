# Implementation Plan: だれでも自分の Firebase プロジェクトで動かせるようにする

**Branch**: `003-own-firebase-project` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-own-firebase-project/spec.md`

## Summary

OSS として、だれでも自分の Firebase プロジェクトで動かせるようにする。デプロイ先の指定（`.firebaserc`）はリポジトリの管理から外す。
テストと Emulator は `--project demo-bowling` を明示して、手元の指定に頼らないようにする（R201・R202）。
Emulator につなぐときは、アプリの接続先をつねに demo にする（R203）。公開用のビルドでは接続の設定を確かめ、欠けていたり、
開発用の設定が残っていたり、デプロイ先と食い違っていたりしたら止める（R204）。`firebase deploy` の前に自動でビルドする（R205）。
README と 001 の手順書は、使う人が自分の手元で設定する手順に書き直す。アプリの機能、データの形、ルール、読み書きの回数は変えない。

## Technical Context

**Language/Version**: 001 と同じ。JavaScript（ES2022、ES Modules）。Node.js v26.4.0（開発用）

**Primary Dependencies**: 001 と同じ。新しい依存は入れない。`loadEnv` は既にある Vite のもの。Firebase CLI は `firebase-tools` 15.37.0（開発用、既存）

**Storage**: 変更なし（[data-model.md](./data-model.md)）

**Testing**:
- `firebaseConfigFrom`・`findDeployProblems`: Vitest のユニットテスト（`tests/unit/firebase-config.test.js`、`tests/unit/deploy-check.test.js`）。テストを先に書く
- 001・002 のテスト（unit・rules・e2e）がすべて通ること
- `.firebaserc` が無い状態と、ビルドが止まる場合は [quickstart.md](./quickstart.md) の手順で確かめる

**Target Platform**: アプリは 001 と同じ。開発の手順は macOS・Linux・Windows で同じに動くこと（シェルの変数を設定ファイルに書かない、R205）

**Project Type**: 1 つの Web アプリ（001 と同じ）

**Performance Goals**: なし（ビルドの確かめは一瞬で終わる）

**Constraints**: 本番のプロジェクトを指す値をリポジトリに入れない（FR-201）。手元の設定にかかわらず、テストは demo だけを使う（FR-204）

**Scale/Scope**: 変更は設定のファイル（`.gitignore`、`package.json`、`firebase.json`、`vite.config.js`、`playwright.config.js`）、
`src/firebase.js` と新しい `src/firebase-config.js`・`scripts/deploy-check.js`、文書（README、001 の quickstart.md・tasks.md、CLAUDE.md、`.env.example`）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 理由 |
|---|---|---|
| I. スマホファースト | ✅ | 画面を変えない |
| II. 投球記録が唯一の正 | ✅ | データの形を変えない |
| III. スコア計算は純粋関数・テストファースト | ✅ | `src/score/` は触らない。新しい 2 つの関数も純粋で、テストを先に書く |
| IV. オフラインに強く | ✅ | 送信待ちリストと Service Worker を変えない。e2e の本番ビルドの確かめは、モードを変えても同じ（R206） |
| V. シンプルさ | ✅ | 依存を足さない。プロジェクトの切り替えはファイルの書き換えで行い、仕組みを足さない（R207）。CI や設定の道具は作らない（R209） |
| VI. 無料枠で運用 | ✅ | 読み書きは変わらない（R208）。Spark プランのままデプロイできる |
| VII. 安全性 | ✅ | ルールと認証は変えない。秘密ではない接続の設定だけを手元に置く。本番のプロジェクトにテストが書き込むことを防ぐ（R202・R203） |
| VIII. 日本語 UI とテーマ | ✅ | 画面を変えない。ビルドを止めるときの文も日本語 |

技術制約（Firebase Hosting・Firestore・匿名認証）と品質ゲートは、そのまま守る。Phase 1 の設計のあとで見直しても、違反は無い。

## Project Structure

### Documentation (this feature)

```text
specs/003-own-firebase-project/
├── plan.md
├── research.md          # R201〜R209
├── data-model.md        # 設定の置き場所と確かめること
├── quickstart.md
├── contracts/
│   └── deploy-check.md  # firebaseConfigFrom・findDeployProblems・ビルドのプラグイン
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks で作る
```

### Source Code (repository root)

```text
.gitignore               # .firebaserc を足す
.firebaserc              # git rm --cached（手元には残す）
.env.example             # 4 項目の雛形。VITE_USE_EMULATOR を本番に書かないよう注記
package.json             # emulators・test:rules に --project demo-bowling
firebase.json            # hosting.predeploy: ["npm run build"]
vite.config.js           # build のときの確かめのプラグイン（mode e2e は除く）
playwright.config.js     # 本番ビルドを --mode e2e で作る
scripts/
└── deploy-check.js      # 新規: findDeployProblems
src/
├── firebase-config.js   # 新規: REQUIRED_ENV_KEYS、DEMO_PROJECT_ID、usesEmulator、firebaseConfigFrom
└── firebase.js          # firebase-config.js を使う
tests/unit/
├── firebase-config.test.js
└── deploy-check.test.js
README.md                # 「自分の Firebase プロジェクトで動かす」を足す
specs/001-bowling-score-sharing/quickstart.md   # 「5. デプロイ」を README に合わせる
specs/001-bowling-score-sharing/tasks.md        # T073 の状況を直す
CLAUDE.md                # 現在の状態、コマンド、デプロイの方針
```

**Structure Decision**: 001 と同じ 1 つの Web アプリの構成。ビルドのときだけ使うコードは、アプリに含めないので `scripts/` に置く
（`build/` は `.gitignore` で除外されているため使わない）。

## 実装の注意

- `.env.example` は、権限の設定のため、エージェントには読めない。中身を確かめてから書き換えるよう、利用者に頼む
  （自分が作っていないファイルを、見ずに上書きしない）。
- 手元の `.env.local` に `VITE_USE_EMULATOR=1` などがあると、変更のあとは `npm run build` が止まる。これは意図した動き。
  利用者に伝える。
- 001 の T073 の残り（作者自身の本番のプロジェクトへのデプロイ）は、この機能のあとで、新しい README に従って行う。
  `firebase deploy` は利用者に確かめてから実行する。

## Complexity Tracking

違反は無いので、書くことは無い。
