---

description: "Task list for 002-connection-wait-feedback"
---

# Tasks: 通信を待つ操作で止まったままにしない

**Input**: Design documents from `/specs/002-connection-wait-feedback/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: 書く。憲章 III と plan.md の Testing のとおり、`withDeadline` はテストを先に書き、失敗を確かめてから実装する。
画面のテストも、実装の前に書いて失敗を確かめる。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**データの制約**: data-model.md に Firestore のフィールドの変更は無いので、`Entity.field` の引用が要るタスクは無い。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)

---

## Phase 1: Setup

**Purpose**: 変える前の状態を確かめる

- [X] T001 変える前に `npm run test:unit` と `npm run test:rules` を実行し、すべて通ることを確かめる（tests/unit/、tests/rules/）。通らなければ、ここで止めて報告する

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 待つ時間の上限と、幹事の操作への適用。US1 と US2 の両方が使う

**⚠️ CRITICAL**: この段階が終わるまで、US1・US2 の画面の作業は始めない

- [X] T002 tests/unit/deadline.test.js を作る。contracts/deadline-module.md の表の 5 つの場合（期限内に解決・期限内に失敗・期限切れで `ConnectionTimeoutError`（`code: 'timeout'`）・期限のあとの失敗で未処理の拒否が出ない・期限のあとの解決で何も起きない）と、決まったあとに `vi.getTimerCount()` が 0 になることを、Vitest の偽のタイマー（`vi.useFakeTimers()`）で確かめる。`npm run test:unit` で、モジュールが無いために失敗することを確かめる
- [X] T003 src/data/deadline.js を作る。`CONNECTION_DEADLINE_MS`（10_000）、`ConnectionTimeoutError`、`withDeadline(promise, ms)` を contracts/deadline-module.md のとおりに実装する。Firebase と DOM には依存させない。T002 のテストが通ることを確かめる
- [X] T004 src/data/admin-ops.js の外向きの 13 の操作（contracts/deadline-module.md の「admin-ops.js での使い方」の一覧）を、認証を待つ所（`uid()`）から書き終わるまでの全体を `withDeadline` で包む。入力の確かめ（`createEvent` の日付が過去・ゲーム数の範囲、`updateEvent` の日付の形式など）は、通信を待つ前に行うよう並べ替える（spec の FR-106）。`friendlyError` は `err.code === 'timeout'` のときに `err.message` を返す。`laneHasRolls`・`lastGameHasRolls` など通信しない関数は包まない

**Checkpoint**: 幹事の操作は、通信できなくても 10 秒で必ず失敗として返る

---

## Phase 3: User Story 1 - 通信できないときにイベントを作ろうとすると、理由が分かる (Priority: P1) 🎯 MVP

**Goal**: トップ画面で「イベントを作る」を押したあと、通信できなくても止まったままにならない

**Independent Test**: 通信できない状態でイベントを作ろうとし、「通信を待っています…」→「通信できないため作れませんでした…」と変わり、
ボタンがまた押せて入力が残ることを確かめる。通信を戻してもう一度押すと作れる

### Tests for User Story 1

- [X] T005 [US1] tests/e2e/connection-wait.spec.js を作り、US1 のテストを書く（research.md の R108）。(a) ページを開く前に `page.route` で 127.0.0.1:9199 への通信をすべて失敗させ、「イベントを作る」を押す。1 秒以内に `role="status"` の「通信を待っています…」が出ることと、ボタンが押せない（`toBeDisabled()`）ことを確かめる。押した時刻から `role="alert"` の「通信できないため作れませんでした」が出るまでの時間を測り、9〜12 秒であること（spec の SC-101、research.md の R108。(b) のオフラインでは SDK が先に失敗を返すことがあるので 12 秒以内だけを確かめる）、ボタンが押せ、`#ev-name`・`#ev-date`・`#ev-games` の値が残ることを確かめる。(b) ページを開いて認証が済んでから `context.setOffline(true)` にして同じことを確かめ、`setOffline(false)` に戻してもう一度押すと幹事画面に移ることを確かめる。(c) 通信できる状態で `#ev-date` に昨日の日付を入れて押すと、1 秒以内に「イベント日が過去のため作れません」が出て、「通信を待っています…」は出ないことを確かめる（spec の FR-106）。`tests/e2e/fixtures.js` の `clearAll` を使う。`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test connection-wait --project=iphone-se"` で、失敗することを確かめる

### Implementation for User Story 1

- [X] T006 [US1] src/ui/views/top.js を contracts/ui-feedback.md の「トップ画面」のとおりに直す。`role="status"` の文の要素を足し、送信して 300ms たっても終わらなければ「通信を待っています…」を出す。結果が出たら消す。`err.code === 'timeout'` のとき（`unavailable` など 001 の `friendlyError` が通信の失敗とみなすものも含む）は「通信できないため作れませんでした。電波の良い場所でもう一度お試しください。」を出し、それ以外はこれまでどおり `friendlyError` の文を出す。失敗したらボタンを押せる状態に戻し、入力欄の値は変えない。画面を移ったあとに結果が来ても文を書き換えない
- [X] T007 [US1] T005 のテストを iphone-se で実行して通ることを確かめ、続けて `tests/e2e/create-event.spec.js` も通ることを確かめる（通信できるときの見た目が変わっていないこと。spec の SC-104）

**Checkpoint**: US1 だけで、実際に見つかった不具合（Emulator が無いと押したまま止まる）が直っている

---

## Phase 4: User Story 2 - ほかの幹事の操作でも止まったままにならない (Priority: P2)

**Goal**: 幹事画面のすべての保存の操作で、待っている表示が出て、10 秒で結果が分かる

**Independent Test**: イベントを作ったあと通信を切り、幹事画面でメンバーを追加しようとして、待つ通知、保存できなかった通知、
押せるボタン、一覧に出ないこと、入力が残ることを確かめる

### Tests for User Story 2

- [X] T008 [US2] tests/e2e/connection-wait.spec.js に US2 のテストを足す。イベントを作って幹事画面を開き、`context.setOffline(true)` にしてから `#new-name` に名前を入れて追加する。1 秒以内に「保存しています… 通信を待っています」の通知が出て、追加のボタンが押せない（`toBeDisabled()`）ことを確かめる。待っているあいだに `#new-name` のフォームを `requestSubmit()` でもう一度送る（ボタンが押せなくても送れるので、`run()` の key ではじく仕組みを確かめられる）。押してから「通信できないため保存できませんでした」の通知が出るまでが 12 秒以内であること、追加のボタンが押せ、メンバーの一覧にその名前が無く、`#new-name` の値が残ることを確かめる。そのあと通信を戻し、SDK のやり直しが終わるまで（15 秒）待ってから、その名前のメンバーが 0 人か 1 人であること（2 人ではない。spec の US2 のシナリオ 4）を確かめる。0 人なら追加をもう一度押し、1 人になることを確かめる（SC-103。research.md の R103・R108）。さらに、オフラインにして割り当ての投球順（`#as-order-<playerId>`）を 2 回続けて変え（1 回目の送信が終わる前に 2 回目を変える）、1 秒後に通信を戻す。1 回目が上限の前に届き、続けて 2 回目の値が送られて、Emulator のデータ（`tests/e2e/fixtures.js` の `readScore`）が 2 回目の値になり、そのあと前の値で上書きされないことを確かめる（spec の FR-102 のただし書き）。通信を戻すのを上限より前にするのは、待つのをやめたあとで届くかどうかが不定なため（research.md の R103）。実行して失敗することを確かめる
- [X] T009 [US2] tests/e2e/connection-wait.spec.js に、FR-108・FR-109 のテストを足す。幹事画面でゲーム 2 を追加して割り当て、入力画面でゲーム 1 を開いて準備を済ませる（通信できる状態で）。(a) `context.setOffline(true)` にし、ゲーム 1 に投球を 5 回入力する。そのあいだに「保存できませんでした」の警告が 1 回も出ず、投球がスコア表に出ることを確かめる（FR-108）。(b) オフラインのまま、まだ開いていないゲーム 2 に切り替える。警告が出ないことを確かめる（FR-109。準備が済んでいないので、ゲーム 2 には入力できないのは 001 のとおり）。(c) `setOffline(false)` に戻すと、操作なしで、ゲーム 1 の投球が Emulator のデータ（`readScore`）に届き、ゲーム 2 の準備が済んで入力できるようになることを確かめる。T012・T013 の前に書き、失敗することを確かめる

### Implementation for User Story 2

- [X] T010 [US2] src/ui/views/admin.js の `run()` を contracts/ui-feedback.md の「幹事画面」のとおりに直す。引数に `key`（contracts/ui-feedback.md の例のとおり、操作の種類と対象の ID と、入力の欄なら欄の名前）と、押したボタン（任意）と、入力の欄の操作かどうか（`coalesce`）を足す。同じ `key` が送信中のとき、ボタンの操作は何もしない。入力の欄の操作は、最後の値の操作を 1 つだけ覚えておき、送信が終わったら（成功でも失敗でも）それを 1 回実行する（FR-102、research.md の R105a）。300ms たっても終わらなければ key `admin-wait` の通知「保存しています… 通信を待っています」を出し、結果が出たら消す。送信中は押したボタンを押せなくし、終わったら戻す（描き直しで置き換わったボタンは、送信中の `key` を見て押せなくする）。`run()` を呼ぶすべての所（イベント・メンバー・家族・レーン・割り当て・ゲームの各セクション）に `key` を渡す。割り当て（レーン・順番・ハンデ）、家族の名前、レーンの名前、メンバーの名前と家族の保存は `coalesce` にする
- [X] T011 [US2] src/ui/views/admin.js の、ゲームを開いたときの `ensureGameScores` を contracts/ui-feedback.md の「ゲームを開いたときの準備」の表のとおりにする（spec の FR-109、research.md の R109）。`navigator.onLine` が `false` なら試みない。通信で失敗したら `ensured` からそのゲームを除き、警告はそのゲームについて 1 回だけ出す。`window` の `online` イベントで描き直してやり直す（画面を離れたらイベントを外す）。待つ通知は出さない。T010 と同じファイルなので T010 のあとに行う
- [X] T012 [P] [US2] src/ui/views/input.js の `ensureGameScores` も、T011 と同じ表のとおりにする。投球の入力のたびの描き直しでは、やり直さない（spec の FR-108）
- [X] T013 [US2] T008 と T009 のテストを iphone-se で実行して通ることを確かめ、続けて `tests/e2e/edit-game.spec.js`、`tests/e2e/input-lane.spec.js`、`tests/e2e/offline-sync.spec.js` も通ることを確かめる

**Checkpoint**: US1 と US2 の両方が、それぞれ単独で動く

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T014 `npm run test:unit`、`npm run test:rules`、`npm run test:e2e` をすべて実行して通ることを確かめる（幅 360px・768px、ライト・ダーク、オフラインの投球の入力 `tests/e2e/offline-sync.spec.js` を含む。spec の SC-104、FR-108）
- [X] T015 [P] CLAUDE.md の「実装で気をつけること」に「幹事の操作（`src/data/admin-ops.js`）は `withDeadline` で包み、通信できなくても 10 秒で返す」を一行足す。「現在の状態」に 002 のことを足す
- [ ] T016 specs/002-connection-wait-feedback/quickstart.md の「手で確かめる」の 1〜3 を行う。本物の端末やブラウザの操作が要る所は、利用者に頼み、結果を記録する
- [X] T017 `/speckit-analyze` で spec.md・plan.md・tasks.md の食い違いが無いことを確かめる

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**: すぐ始められる
- **Foundational（Phase 2）**: Setup のあと。T002 → T003 → T004 の順（テストを先に書く）
- **US1（Phase 3）**: Foundational のあと。T005（失敗を確かめる）→ T006 → T007
- **US2（Phase 4）**: Foundational のあと。US1 には依存しない。ただし T008・T009 は T005 と同じファイルなので、US1 と並べて進めるときは T005 → T008 → T009 の順に書く
- **Polish（Phase 5）**: US1・US2 のあと

### Within Each User Story

- テストを書いて失敗を確かめてから実装する
- US2 では T008・T009（テスト）→ T010 → T011（同じファイル）。T012 は T010 と並べて進められる → T013

### Parallel Opportunities

- T012（input.js）は T010・T011（admin.js）と並べて進められる
- T015（CLAUDE.md）は T014 と並べて進められる
- US1 と US2 は、T004 のあとなら並べて進められる（e2e のファイルだけ順に書く）

---

## Parallel Example: User Story 2

```bash
# admin.js と input.js は別のファイルなので、並べて進められる:
Task: "T010 src/ui/views/admin.js の run() に key・待つ通知・2 回目の扱いを足す"
Task: "T012 src/ui/views/input.js の ensureGameScores を、オフラインでは試みず online でやり直すようにする"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1（T001）で、変える前にテストが通ることを確かめる
2. Phase 2（T002〜T004）で上限を作り、幹事の操作に入れる。この時点で、どの画面でも「止まったまま」は無くなる（表示は 001 のエラーの文のまま）
3. Phase 3（T005〜T007）でトップ画面の表示を直す。**ここで止めて確かめてもよい**（見つかった不具合はここで直る）

### Incremental Delivery

1. Setup と Foundational → 止まったままは無くなる
2. US1 → トップ画面で待つ表示と作れなかった理由が出る（MVP）
3. US2 → 幹事画面でも待つ表示が出て、同じ操作を続けて実行できなくなる
4. Polish → 全体のテスト、文書、手での確認
