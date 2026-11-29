---

description: "Task list for 005-auth-config-error"
---

# Tasks: 匿名認証の設定の誤りでやり直し続けず、理由を伝える

**Input**: Design documents from `/specs/005-auth-config-error/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: 書く。憲章 III と plan.md の Testing のとおり、新しいモジュールはテストを先に書き、失敗を確かめてから実装する。
画面のテストも、実装の前に書いて失敗を確かめる（spec の Issue の「UI を変えるならテストを足す」）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**データの制約**: Firestore と localStorage の形は変えない。制約のあるフィールドは、data-model.md の「識別の状態」
（`識別の状態.phase`・`識別の状態.code`・`識別の状態.cause`・`識別の状態.failures`）だけで、実装するタスクで引用する。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup

**Purpose**: 変える前の状態を確かめる

- [X] T001 変える前に `npm run test:unit` と `npm run test:rules` を実行し、すべて通ることを確かめる（tests/unit/、tests/rules/）。通らなければ、ここで止めて報告する

---

## Phase 2: Foundational（すべてのストーリーの前提）

**Purpose**: 失敗を分ける純粋関数と、識別の状態のモジュール（research.md の R401〜R404、contracts/auth-status-module.md）

**⚠️ CRITICAL**: US1・US2 はこれが終わるまで始めない

- [X] T002 [P] `classifyAuthError`・`authErrorHint` のテストを書く。research.md の R402 の表の各行（前方一致のリファラー・API の制限のコードを含む）、`transient`・`unknown` の判定、`undefined`、手がかりの文が cause ごとに日本語で空でなく、設定の値を含まないこと（contracts/auth-status-module.md の「テストで必ず確かめる」）。tests/unit/auth-errors.test.js。実行して失敗を確かめる
- [X] T003 [P] `createAuthStatus` のテストを偽のタイマーで書く。間隔（1→2→4…最大 30 秒）、設定の誤りで `failed` が `null`・`canRetry()` が false・5 分すすめても購読が呼ばれ直さない、分からない失敗の 3 回目で `unknown-error`、違うコード・一時的な失敗で数え直す、成功で `ready`、`waitForAuth` の 3 つの場合（すでに config-error、途中で config-error、ready で uid）。data-model.md の `識別の状態.phase`・`識別の状態.code`・`識別の状態.cause`・`識別の状態.failures` と「移り変わり」に沿う。tests/unit/auth-status.test.js。実行して失敗を確かめる
- [X] T004 [P] `classifyAuthError`・`authErrorHint` を実装し、T002 を通す（research.md の R402、`識別の状態.cause` の値は data-model.md のとおり）。Firebase・DOM に依存させない。src/data/auth-errors.js
- [X] T005 `createAuthStatus` を実装し、T003 を通す（data-model.md の `識別の状態.phase`・`識別の状態.code`・`識別の状態.cause`・`識別の状態.failures`、research.md の R404・R405）。T004 の `classifyAuthError` を使う。src/data/auth-status.js
- [X] T006 `trySignIn` を `authStatus` につなぐ: 1 つ作って `authStatus` として出す。成功で `succeeded()`、失敗で `failed(err?.code)` の返す間隔でやり直し、`null` ならやり直さない。`online` の合図は `canRetry()` のときだけ。`console.warn` はコードを添えて残す。`authReady` の形は変えない。src/firebase.js

**Checkpoint**: `npm run test:unit` が通る

---

## Phase 3: User Story 1 - 設定の誤りで識別できないとき、画面で理由が分かる (Priority: P1) 🎯 MVP

**Goal**: 設定の誤りでやり直さず、どの画面でも帯に理由を出し、幹事の操作はすぐ理由を返す

**Independent Test**: 識別の要求に 400 `ADMIN_ONLY_OPERATION` を返す状態で開き、帯の文・「読み込み直す」・「詳しく」が出て、
要求が繰り返されず、「イベントを作る」がすぐ設定の問題の文を返すこと（quickstart.md の表）

### Tests for User Story 1

- [X] T007 [US1] 画面のテストを書く（research.md の R407 のとおり `page.route('**/accounts:signUp*')` で 400 を返す）: (1) `ADMIN_ONLY_OPERATION` で 5 秒以内に `data-status="auth-error"`・`data-auth-phase="config-error"` の帯の文と「読み込み直す」が出る。10 秒待っても要求は 1 回。「詳しく」を開くとコード `auth/admin-restricted-operation` と確かめる所が出る (2) `CONFIGURATION_NOT_FOUND` で同じく出て、確かめる所が「Authentication を始める」になる (3) トップ画面で「イベントを作る」を押すと 1 秒以内にフォームの `role="alert"` に設定の問題の文、入力が残る (4) 投球の入力の画面で投球を入れると送信待ちの件数と設定の問題の文の両方が出る (5) 横取りをやめて「読み込み直す」を押すと文が消える (6) 幅 360px で「詳しく」を開いてもページ全体が横にずれない。tests/e2e/auth-config-error.spec.js。実行して失敗を確かめる

### Implementation for User Story 1

- [X] T008 [US1] `connected()` を `withDeadline(authStatus.waitForAuth(authReady).then(fn))` にする。`isConnectionError` は `auth-config` を含めない。`friendlyError` は `auth-config` に contracts/auth-status-module.md の文を返す。入力の確かめは `connected()` の前のまま（002 の FR-106）。src/data/admin-ops.js
- [X] T009 [US1] 状態の帯が `authStatus` を購読し、`識別の状態.phase`（data-model.md）が `config-error`・`unknown-error` のとき、contracts/ui-auth-error.md の文・「読み込み直す」ボタン・`<details>`（「詳しく」、`authErrorHint(識別の状態.cause)` と `識別の状態.code` を 80 文字で切って出す）を、ほかの表示より前に出す。`el()` で組み立て、`innerHTML` は使わない。解除の関数で購読も外す。src/ui/components/status-bar.js
- [X] T010 [P] [US1] 帯の識別の文の折り返し（`overflow-wrap: anywhere`）と、`summary` のタップ領域 44px 以上・本文 16px 以上、ライト・ダークの両方で既存の `--warn-bg` を使う。src/styles/layout.css
- [X] T011 [US1] T007 を通す。通らなければ、範囲を限って直す（tests/e2e/auth-config-error.spec.js）

**Checkpoint**: US1 の画面のテストが通る

---

## Phase 4: User Story 2 - 通信できないときは、これまでどおり裏でやり直す (Priority: P1)

**Goal**: 一時的な失敗と分からない失敗で、やり直しを続け、設定の問題の文を出さない

**Independent Test**: 識別の要求を abort した状態で初めて開き、設定の問題の文が出ず、横取りをやめると識別が済んで送信待ちが送られること

### Tests for User Story 2

- [X] T012 [US2] 画面のテストを足す: (1) `route.abort()` の間は帯に `data-status="auth-error"` が出ない。横取りをやめると 30 秒以内に識別が済み、送信待ちの投球が送られる（Firestore の `scores` を読んで確かめる） (2) 400 の知らないコード（例: `SOMETHING_UNEXPECTED`）で、識別の要求がやり直され続け、約 3 秒後に `data-auth-phase="unknown-error"` の文が出る。横取りをやめると文が消える。tests/e2e/auth-config-error.spec.js。実行して、実装の前に失敗するものがあれば確かめる

### Implementation for User Story 2

- [X] T013 [US2] T012 を通す。T005・T006 のやり直しの決まりで足りないところがあれば、src/data/auth-status.js と src/firebase.js を直す（ユニットテストを先に足す）
- [X] T014 [US2] 002 の画面のテスト（通信できないときに「通信できないため作れませんでした」と出る）と 001 の offline-sync が、変わらず通ることを確かめる。tests/e2e/connection-wait.spec.js、tests/e2e/offline-sync.spec.js

**Checkpoint**: US1・US2 の画面のテストと、002 の画面のテストが通る

---

## Phase 5: User Story 3 - 本番の失敗の原因を特定して直し、手順に残す (Priority: P2)

**Goal**: README に手順と「識別に失敗したとき」を書き、作者の本番の原因を確かめて直す

**Independent Test**: README だけで新しいプロジェクトに識別が済むところまで進められ、画面の「詳しく」のコードを README の表で引けること

- [X] T015 [P] [US3] README の「自分の Firebase プロジェクトで動かす」を直す: 1 の 2 を「Authentication を開いて『始める』を押し、『ログイン方法』で『匿名』を有効にする」にする。API キーを制限する場合に許すもの（デプロイ先のドメインの HTTP リファラーと、Identity Toolkit API・Cloud Firestore API・Token Service API。research.md の R410）と、承認済みドメイン（ふつうは要らないが確かめる所）の注意を足す。新しい節「識別に失敗したとき」に、帯の「詳しく」とブラウザの開発者ツール（`accounts:signUp` のレスポンスの `error.message`）で見る所と、research.md の R402 の表に沿ったコードごとの直し方を書く。本番のプロジェクト ID や値は書かない。README.md
- [ ] T016 [US3] 手作業（作者）: 本番の URL で `accounts:signUp` の 400 のレスポンス本文の `error.message` を確かめ、実際に返ったコードをそのまま research.md の R408 の「本番で確かめた結果」に書く（見込みは `CONFIGURATION_NOT_FOUND` だが、それに限らない）。research.md の R402 の表（README の「識別に失敗したとき」）でそのコードの原因を決め、その原因に応じて設定を直す（`CONFIGURATION_NOT_FOUND` なら Authentication を始めて「匿名」を有効にする、など）。直したら読み込み直し、識別が済んでイベントを作れるまで、コードの確かめと直すことを繰り返し、結果を書く（本番のプロジェクト ID・API キー・ドメインは書かない）。specs/005-auth-config-error/research.md。001 の T073 とあわせて行う

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T017 `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` をすべて通す（CLAUDE.md の「完了と報告する前に」）
- [X] T018 CLAUDE.md の「現在の状態」と「実装で気をつけること」に、005 を実装したこと、識別の状態は `src/data/auth-status.js` を通すこと（幹事の操作は `waitForAuth`）、残りの手作業（T016）を足す。CLAUDE.md
- [ ] T019 幅 360px と 768px、ライト・ダークで帯の表示を手で確かめる（憲章の品質ゲート）。quickstart.md の手順 1 の表。あわせて、quickstart.md の手順 3（README の手順だけで新しいプロジェクトの識別が済むところまで進められる。SC-405）を確かめる

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 と US2（どちらも Phase 2 に頼る。US2 の T012 は T007 と同じファイルなので、T011 のあと）→ Polish
- US3 の T015 は、ほかと独立に進められる（[P]）。T016 は作者の手作業で、コードの変更を待たなくてよい（直す前に `error.message` を確かめる）
- Phase 2 の中: T002・T003 → T004 → T005 → T006（T004 は T002 だけに頼るので、T003 と並べられる）

## Parallel Example

```text
# Phase 2 の初め
T002 tests/unit/auth-errors.test.js
T003 tests/unit/auth-status.test.js

# US1 の実装の中
T010 src/styles/layout.css（T009 と別のファイル）

# いつでも
T015 README.md
```

## Implementation Strategy

1. **MVP**: Phase 1・2 と US1。本番の不具合（理由が出ず、やり直し続ける）がこれで直る
2. US2 で、通信できないときのふるまいが壊れていないことを固める
3. US3 の README と手作業で、本番を直し、ほかの人が同じ所でつまずかないようにする

---

## Phase 7: Convergence

- [X] T020 状態の帯の識別の失敗の要素（`role="alert"`）を、`識別の状態.phase` と `識別の状態.code`（data-model.md）が変わらない間は使い回し、送信待ちなどで描き直すたびに読み上げが繰り返されたり「詳しく」の焦点が失われたりしないようにする。画面のテストで、投球のあとも同じ要素のままで「詳しく」が開いたままなことを確かめる。src/ui/components/status-bar.js、tests/e2e/auth-config-error.spec.js per FR-404 (partial)
