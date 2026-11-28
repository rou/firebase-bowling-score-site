---

description: "Task list for 003-own-firebase-project"
---

# Tasks: だれでも自分の Firebase プロジェクトで動かせるようにする

**Input**: Design documents from `/specs/003-own-firebase-project/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: 書く。plan.md の Testing のとおり、`firebaseConfigFrom` と `findDeployProblems` はテストを先に書き、失敗を確かめてから実装する。
`.firebaserc` が無い状態と、ビルドが止まる場合は quickstart.md の手順で確かめる。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**データの制約**: Firestore のフィールドは変えない。制約のある項目は、data-model.md の「接続の設定（4 項目）」の表だけで、
それを扱うタスク（T009・T012）で引用する。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup

**Purpose**: 変える前の状態を確かめる

- [X] T001 変える前に `npm run test:unit` と `npm run test:rules` を実行し、すべて通ることを確かめる（tests/unit/、tests/rules/）。通らなければ、ここで止めて報告する

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 接続の設定を組み立てる純粋な関数（R203）。US1（つねに demo）と US3（必要な項目の一覧）の両方が使う

**⚠️ CRITICAL**: この段階が終わるまで、US1・US3 の作業は始めない

- [X] T002 tests/unit/firebase-config.test.js を作る。contracts/deploy-check.md の `src/firebase-config.js` の表の 3 つの場合と、`REQUIRED_ENV_KEYS` が 4 項目であること、`usesEmulator` が `DEV: true` と `VITE_USE_EMULATOR: '1'` で true、それ以外で false になることを確かめる。`npm run test:unit` で、モジュールが無いために失敗することを確かめる
- [X] T003 src/firebase-config.js を作る。`REQUIRED_ENV_KEYS`、`DEMO_PROJECT_ID`、`usesEmulator(env)`、`firebaseConfigFrom(env)` を contracts/deploy-check.md のとおりに書く。demo の値は今の src/firebase.js の既定値（`demo-api-key`・`demo-bowling.firebaseapp.com`・`demo-bowling`・`demo-app-id`）と同じにする。DOM・Firebase に依存させない。T002 が通ることを確かめる
- [X] T004 src/firebase.js の `config` と `usingEmulator` を、`firebaseConfigFrom(import.meta.env)` と `usesEmulator(import.meta.env)` に置き換える。`usingEmulator` の名前の export は残す（ほかのファイルが使っている場合に備え、`grep -rn usingEmulator src` で確かめる）

**Checkpoint**: `npm run test:unit` が通る

---

## Phase 3: User Story 1 - clone しただけで、アカウント無しにテストと開発ができる (Priority: P1) 🎯 MVP

**Goal**: デプロイ先の指定が手元に無くても、手元にどのプロジェクトが指定されていても、テストと開発用の環境が demo だけで動く（FR-203・FR-204）

**Independent Test**: quickstart.md の「2」。`.firebaserc` を退かした状態で、`test:rules`・`test:e2e`・`emulators` と `dev` が動く

- [X] T005 [US1] package.json の `emulators` と `test:rules` のスクリプトに `--project demo-bowling` を付ける（R202）。`test:e2e` は既に付いているので変えない
- [X] T006 [US1] .gitignore の「# firebase」の所に `.firebaserc` を足し、`git rm --cached .firebaserc` で追跡から外す（R201）。手元のファイルが残っていることを `ls .firebaserc` で確かめる
- [X] T007 [US1] quickstart.md の「2」を行う。`.firebaserc` を退かし、`npm run test:rules` と `npm run test:e2e` が通ること、`npm run emulators` と `npm run dev` でイベントを作って入力できることを確かめる。続けて、`default` を demo ではない仮の ID（`not-a-real-project-003`）にした `.firebaserc` を置き、`npm run test:rules` が Emulator だけで通ることを確かめる（US1 の受け入れシナリオ 3、FR-204）。最後に元の `.firebaserc` に戻す。結果を報告する

**Checkpoint**: US1 が単独で確かめられる

---

## Phase 4: User Story 2 - 自分のプロジェクトにデプロイしても、リポジトリに変更が出ない (Priority: P1)

**Goal**: 手順書だけで、自分のプロジェクトを用意してデプロイでき、リポジトリのファイルは変わらない（FR-202・FR-205・FR-206）

**Independent Test**: quickstart.md の「4」（手での確認）。手順書どおりに設定を置いたあと、`git status` に追跡中のファイルの変更が出ない

- [X] T008 [P] [US2] firebase.json の `hosting` に `"predeploy": ["npm run build"]` を足す（R205）
- [ ] T009 [US2] .env.example を、data-model.md の「接続の設定（4 項目）」の 4 項目を空の値で並べた雛形にする。`VITE_USE_EMULATOR` は公開用に書かないこと、本番の値は `.env.production.local` に書くこと（R207）を注記する。**エージェントは権限の設定でこのファイルを読めないので、書き換える前に利用者に今の中身を確かめてもらう**（見ずに上書きしない）
- [X] T010 [US2] README.md の「### デプロイ」を、「## 自分の Firebase プロジェクトで動かす」に書き換える。FR-205 の項目を上から順に書く: プロジェクトの作成（Spark プラン）→ 匿名認証の有効化 → Firestore の作成（`asia-northeast1`、あとから変えられない）→ ウェブアプリの登録と `.env.production.local` への 4 項目 → `npx firebase login` → `npx firebase use --add`（`.firebaserc` は手元だけに作られる）→ `npx firebase deploy --only hosting,firestore:rules`（ビルドは `predeploy` で自動）→ 公開された URL での確かめ方。FR-206 のために、別名を複数持つ場合の `npx firebase use <別名>` と、そのとき `.env.production.local` も書き換えること（忘れるとビルドが止まる。R204 の 4）を書く。「必要なもの」の Firebase プロジェクトの行と「開発の状況」も、この方針に合わせる。すでに clone している人向けに、この変更を取り込むと `.firebaserc` が消えること、手で書き足していた場合は退かしてから取り込み、元に戻すか `npx firebase use --add` で指定し直すことを短く書く（spec の Edge Cases）
- [X] T011 [P] [US2] specs/001-bowling-score-sharing/quickstart.md の「5. デプロイ」を、README.md の新しい節を指す短い説明に書き換える。`.firebaserc` の `demo-bowling` を書き換える、という記述を消す（FR-209）

**Checkpoint**: US2 の手順書がそろう（実際のデプロイは Phase 6 のあと、利用者の確認を得て行う）

---

## Phase 5: User Story 3 - 間違ったつなぎ先のまま公開しない (Priority: P2)

**Goal**: 設定が欠けている、開発用の設定が残っている、デプロイ先と食い違っている場合に、公開用のビルドを止める（FR-207・FR-208）

**Independent Test**: quickstart.md の「3」

- [X] T012 [P] [US3] tests/unit/deploy-check.test.js を作る。contracts/deploy-check.md の `findDeployProblems` の表の 8 つの場合を確かめる。対象の項目は data-model.md の「接続の設定（4 項目）」の `VITE_FIREBASE_API_KEY`・`VITE_FIREBASE_AUTH_DOMAIN`・`VITE_FIREBASE_PROJECT_ID`・`VITE_FIREBASE_APP_ID`・`VITE_USE_EMULATOR` の「確かめること」の列のとおり。文に項目の名前が含まれることを確かめる。`npm run test:unit` で、モジュールが無いために失敗することを確かめる
- [X] T013 [US3] scripts/deploy-check.js に `findDeployProblems(env, { deployProject })` を作る。項目の一覧は src/firebase-config.js の `REQUIRED_ENV_KEYS` を使う。文は日本語。T012 が通ることを確かめる
- [X] T014 [US3] vite.config.js に、contracts/deploy-check.md の「vite.config.js のプラグイン」のとおりのプラグインを足す（`apply: 'build'`、`mode === 'e2e'` では何もしない、`loadEnv(mode, root, 'VITE_')` と `process.env.GCLOUD_PROJECT` を渡す、問題があれば README の節の名前を添えた Error を投げる）。既存の `serviceWorkerManifest` は変えない
- [X] T015 [US3] playwright.config.js の本番ビルドの `command` を `npx vite build --mode e2e --outDir dist-e2e --emptyOutDir && ...` にし、コメントに理由（R206）を書く
- [X] T016 [US3] quickstart.md の「3」の 4 つのコマンドを動かし、止まる 3 つで終了コードが 0 以外になり、文が出ること、最後の 1 つが通ることを確かめる。手元の `.env.production.local` や `.env.local` の値に結果が左右された場合は、そのことを報告する。終わったら `dist/` の中身は気にしなくてよい（`.gitignore` 済み）

**Checkpoint**: US3 が単独で確かめられる

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T017 [P] CLAUDE.md を直す。「現在の状態」に 003 を足し、T073 は README の新しい手順で行うことを書く。「コマンド」の `npm run build` に、本番の設定が無いと止まること、`firebase deploy` が `predeploy` でビルドすることを書く。「テストで使う Firebase のプロジェクト ID」の行に、`.firebaserc` はリポジトリの管理の外で、スクリプトは `--project demo-bowling` を明示していることを書く（FR-209）
- [X] T018 [P] specs/001-bowling-score-sharing/tasks.md の T073 の「状況」を、003 の方針（`.firebaserc` は手元だけ、手順は README）に合わせて書き直す。チェックは付けない（デプロイはまだ）
- [X] T019 `npm run test:unit`、`npm run test:rules`、`npm run test:e2e` をすべて動かし、通ることを確かめる（SC-205）。失敗したら、範囲を限って直し、直らなければ止めて報告する
- [X] T020 `git status` で、追跡中のファイルの変更が、このタスクで変えたものだけであること、`.firebaserc` が削除として 1 回だけ出ていて、手元には残っていることを確かめる（SC-202）。リポジトリの中に本番のプロジェクト ID が無いことを `git grep` で確かめる（FR-201）
- [ ] T021 quickstart.md の「4」（自分のプロジェクトへのデプロイ）は、利用者の手での確認として残す。`firebase deploy` は外に公開する操作なので、エージェントは利用者に確かめてから実行する

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 依存なし
- **Foundational (Phase 2)**: Setup の後。US1・US3 の前提
- **US1 (Phase 3)**: Foundational の後
- **US2 (Phase 4)**: Setup の後ならいつでも始められる（文書と firebase.json だけ）。README の説明は、US3 の止まる条件（R204）を前提に書く
- **US3 (Phase 5)**: Foundational の後
- **Polish (Phase 6)**: すべての後

### Within Each User Story

- テスト（T002・T012）を先に書き、失敗を確かめてから実装する
- T013 は T003 の `REQUIRED_ENV_KEYS` を使う
- T015 は T014 の後（先に入れても害は無いが、T014 の確かめを e2e で試すため）

### Parallel Opportunities

- T008・T011 は、ほかのファイルと重ならないので並べてできる
- T012 は、T003 が終われば US1 と並べてできる
- T017・T018 は並べてできる

---

## Parallel Example: User Story 2

```bash
Task: "T008 firebase.json に predeploy を足す"
Task: "T011 001 の quickstart.md の「5. デプロイ」を書き換える"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1・2 を終える
2. Phase 3（US1）を終え、`.firebaserc` 無しでテストが通ることを確かめる
3. ここで止めても、clone した人はテストと開発ができる

### Incremental Delivery

1. US1 → 加わる人が開発できる
2. US2 → 使う人が自分のプロジェクトにデプロイできる
3. US3 → 間違ったつなぎ先のまま公開することを防ぐ
4. Polish → 文書をそろえ、すべてのテストを通す

## Phase 7: Convergence

- [X] T022 vite.config.js の `build` に、依存ライブラリの著作権とライセンスの表示（`@license` などのコメント）を成果物に残す設定を足す（Vite 8 / rolldown の出力の設定。使えるオプションは node_modules/vite の型定義で確かめる）。`npx vite build --mode e2e --outDir <作業用のフォルダ>` で作り、成果物の JavaScript に `@license` が残ることを `grep -c` で確かめる per FR-212 (missing)
- [X] T023 リポジトリの直下に LICENSE を作る。MIT の全文で、著作権の表示は `Copyright (c) 2026 rou` per FR-211 (missing)
- [X] T024 package.json に `"license": "MIT"` を足す per FR-211 (missing)
- [X] T025 README.md の末尾に「## ライセンス」の節を足す。MIT であること、LICENSE へのリンク、公開した成果物には依存ライブラリ（Firebase SDK は Apache-2.0 など）の表示が含まれることを書く per FR-211 (missing)
- [X] T026 specs/003-own-firebase-project/quickstart.md に、成果物に著作権の表示が残っていることを確かめる手順（T022 の確かめ方）を足す。CLAUDE.md の「依存関係」に近い所に、実行時の依存を足すときは MIT と両立するライセンスか確かめることを書く per FR-212 / spec Assumptions (partial)

## Phase 8: PR #1 のレビューへの対応

- [X] T027 scripts/deploy-check.js の `findDeployProblems` に `devBuild` を足し、true なら `NODE_ENV` を外すよう促す文を返す。vite.config.js から `config.env.DEV === true` を渡す（`--mode e2e` は今までどおり対象外）。先に tests/unit/deploy-check.test.js にテストを足し、失敗を確かめてから実装する。contracts/deploy-check.md・research.md の R204・README の止まる条件・CLAUDE.md を合わせる per FR-208 (partial)
- [X] T028 README.md の「3. 公開されたことを確かめる」と quickstart.md の「4」を、`firebase deploy` が表示する `Hosting URL` を開く形に直す（サイトの名前はプロジェクト ID と違うことがある） per FR-205 (partial)
- [X] T029 quickstart.md の「3」を、設定のファイルが無い clone で、シェルの変数を空にして動かす手順に直す（手元の設定に結果が左右されないように） per SC-204 (partial)
