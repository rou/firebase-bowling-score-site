---

description: "Task list for 012-settle-written-rolls"
---

# Tasks: すばやく続けて入力しても、投球を取りこぼさない

**Input**: Design documents from `/specs/012-settle-written-rolls/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/outbox-settle.md、quickstart.md

**Tests**: ユニットテスト（`tests/unit/outbox.test.js`。FR-1112）と画面のテスト（`tests/e2e/rapid-input.spec.js`。FR-1113）を、
各ストーリーで先に書き、いまのコードで失敗することを確かめてから直す（憲章 III の書き方に合わせる）。retries は足さない（FR-1111）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1〜US3)

---

## Phase 1: Setup

- [X] T001 `src/data/outbox.js`（`doFlush`・`pendingFor`・`notify` の順）、`src/data/event-store.js`（`setOverlay`・`rollsOf`・`isPending`・`onScoreChange` と `notify` の順）、`src/data/session.js`（`setOverlay` と `watchConflicts` のつなぎ方）、`tests/unit/outbox.test.js`（`make` の形）を読み、直す所とテストの置き場所を決める（research.md の R1101〜R1105、contracts/outbox-settle.md）

---

## Phase 2: Foundational (Blocking Prerequisites)

なし（新しい部品は作らない。送信待ちリストと event-store の今の部品に足す）。

---

## Phase 3: User Story 1 - 続けてすばやく入力しても、すべての投球が順に残る (Priority: P1) 🎯 MVP

**Goal**: 書けた値を、サーバーから同じ値が届くまで表示に重ね、巻き戻りの隙間をなくす

**Independent Test**: 書けた瞬間の通知の中で次のキーを送る画面のテストで、「7 → 2」が `[7, 2]` になり、「5 → /」で 3 投目に進む（quickstart.md の 2）

### Tests for User Story 1（先に書いて、失敗を確かめる）

- [X] T002 [P] [US1] `tests/unit/outbox.test.js` に「つなぎの表示（012）」の describe を足す: (a) `written` のあと `displayFor` が `after` を返し、`pendingFor` は `null`・`pending()` は空、(b) `notify()` の受け手の中で `displayFor` がすでに `after`（R1103）、(c) `serverRolls` が `after` と同じなら置かない（R1104）、(d) 送信待ちがあれば `displayFor` は送信待ちのいちばん新しい `after`（FR-1105）、(e) `observe(docId, after)` で終わり `null` に戻る、(f) `storage` に何も足されない（FR-1108。data-model.md の「つなぎの表示」.rolls）（`serverRolls` による判定は、PR #22 のレビューで T018 に置き換えた）
- [X] T003 [P] [US1] `tests/e2e/rapid-input.spec.js` を作る（R1107）: ページから `import('/src/data/session.js')` し、`outbox.subscribe` の中で `lastWritten(docId)` が変わった最初の通知の中で `document.dispatchEvent(new KeyboardEvent('keydown', { key }))` を送る。(1) 「7」→「2」でサーバーの `rolls` が `[7, 2]`、見出しが次の人、(2) 10 フレーム目で「5」→「/」で 3 投目に進む（`seedEvent` で 9 フレーム分の `rolls` を入れておく）、(3) 8 投を続けて入力する間、`store.rollsOf` の長さが一度も短くならない（SC-1103）。`fixtures.js` の `clearAll`・`seedEvent`・`readScore`・`threePlayersOneLane` を使う
- [X] T004 [US1] T002 と T003 を、いまのコードで動かして失敗することを確かめ、失敗の内容を `specs/012-settle-written-rolls/loop-log.md` に書く（`npx vitest run tests/unit/outbox.test.js`、`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test rapid-input --project=iphone-se"`）

### Implementation for User Story 1

- [X] T005 [US1] `src/data/outbox.js` に、つなぎの表示を足す: メモリだけの `settling` の Map（data-model.md の「つなぎの表示」.rolls・.earlier・.timer）、deps の `serverRolls`（contracts/outbox-settle.md）、`doFlush` で `written` のとき op を外す前に置く（R1103・R1104）、`displayFor(docId)`、`observe(docId, rolls)` の「同じ値なら終えて `notify()`」。`pendingFor`・`pending()` は変えない（`serverRolls` による判定は、PR #22 のレビューで T018 に置き換えた）
- [X] T006 [US1] `src/data/event-store.js` の `setOverlay(rollsFn, pendingFn)` を、表示の値（`rollsOf`）と送信待ちか（`isPending`）を別に受ける形にする。`pendingFn` を省いたら `rollsFn` を使う（contracts/outbox-settle.md）
- [X] T007 [US1] `src/data/session.js` で、`createOutbox` に `serverRolls: (id) => store.state.scores.get(id)?.rolls ?? null` を渡し、`store.setOverlay((id) => outbox.displayFor(id), (id) => outbox.pendingFor(id))` にし、`store.onScoreChange` で `hasPendingWrites` も `fromCache` も false の更新について `outbox.observe(ch.docId, ch.rolls)` を呼ぶ（R1105）（`serverRolls` による判定は、PR #22 のレビューで T018 に置き換えた）
- [X] T008 [US1] T002 と T003 が通ることを確かめる（T004 と同じコマンド。`rapid-input` は全端末で）

**Checkpoint**: 続けて入力しても投球が消えない・無視されない（US1 だけで MVP）

---

## Phase 4: User Story 2 - ほかの端末の入力や「1 つ戻す」は、これまでどおり働く (Priority: P1)

**Goal**: つなぎの表示の終え方（前に書いた値・違う値・30 秒）と、拒否・「1 つ戻す」・上書きの通知との関わりを、spec のとおりにする

**Independent Test**: ユニットテストで終え方を確かめ、既存の上書きの通知・「1 つ戻す」・オフラインのテストがそのまま通る

### Tests for User Story 2（先に書いて、失敗を確かめる）

- [X] T009 [US2] `tests/unit/outbox.test.js` の「つなぎの表示（012）」に足す: (a) 続けて 2 回書けたら `rolls` が置き換わり、前の値の `observe` では終わらない（FR-1101・FR-1103。data-model.md の「つなぎの表示」.earlier）、(b) 書いた値ともどの前の値とも違う値の `observe` で終わる、(c) 「1 つ戻す」（`kind: 'undo'`）が書けたら置き換わり、戻す前の値が遅れて `observe` されても終わらない（User Story 2 のシナリオ 2）、(d) `rejected` と `undo-conflict` では置かず、前からのつなぎの表示はそのまま（Edge Cases）、(e) Vitest の偽の時計（`vi.useFakeTimers`）で、最後に置いてから `settleMs`（既定 30000）で終わり、置き換えるとかけ直される（R1106。deps の `timers`）、(f) 終えるたびに `notify()` が呼ばれる。T005 のあとのコードで、足したテストが失敗することを確かめる

### Implementation for User Story 2

- [X] T010 [US2] `src/data/outbox.js` に、`earlier` への積み方、`observe` の「前に書いた値なら続ける・どれとも違えば終える」、`settleMs` と `timers` の deps と 30 秒のタイマー（置くたびにかけ直し、終えたら消す）、`rejected`・`undo-conflict` で置かないことを足す（R1104〜R1106、data-model.md の移り変わり）。T009 が通ることを確かめる
- [X] T011 [US2] 上書きの通知と「1 つ戻す」とオフラインが変わらないことを確かめる: `npm run test:unit`（`conflicts.test.js`・`history.test.js` を含む）と、`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test conflict offline-sync input-lane edit-game connection-wait"`

**Checkpoint**: つなぎの表示が spec のとおりに始まり、終わる

---

## Phase 5: User Story 3 - 画面のテストが安定し、所要時間がわかる (Priority: P2)

**Goal**: 落ちやすかったテストが落ちないことを確かめ、全体の所要時間を記録する

**Independent Test**: quickstart.md の 3 と 4

- [X] T012 [US3] `input-lane` と `mark-icons` を 3 端末 × `--repeat-each=24`（各テスト 72 回）で動かし、失敗が 0 であることを確かめる（quickstart.md の 3。SC-1102）。結果を `specs/012-settle-written-rolls/loop-log.md` に書く。`playwright.config.js` に `retries` が無いことも確かめる（FR-1111）。繰り返しで、ほかの原因の失敗が見つかったら、原因を確かめてから直す（待ちや retries は足さない）。1 回目で見つかった `tests/e2e/mark-icons.spec.js` の `buttonLook`（2 つのボタンを別々の呼び出しで読み、その間の描き直しで外された古いボタンを読む）は、1 回の呼び出しで同時に読む `buttonLooks` に直した（R1108）
- [X] T013 [US3] `time npm run test:e2e` で全体を動かし、所要時間と件数（通過・失敗・スキップ）を `specs/012-settle-written-rolls/loop-log.md` に書く（SC-1105。直す前は 482 秒、241 件通過・1 件失敗・2 件スキップ）

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T014 [P] `specs/001-bowling-score-sharing/research.md` の R1 に、つなぎの表示の段落を足す（トランザクションは手元のキャッシュに先に入らないので、書けてからサーバーの値が届くまで書いた値を出す。012 の R1101 を参照。R1109）
- [X] T015 [P] `CLAUDE.md` を直す: 「現在の状態」に 012 を足し、「画面のテストは…まれに落ちることがある」を直したことに書き換える。「実装で気をつけること」の送信待ちリストの行に、`displayFor`（表示）と `pendingFor`（送信待ち）の使い分けと、`observe` で届いたことを知らせる決まりを足す（R1109）
- [X] T016 `npm run test:unit` と `npm run test:rules` を通す（T013 で `test:e2e` は通っている。T014・T015 のあとにコードを変えたら、`test:e2e` ももう一度通す）
- [ ] T017 quickstart.md の 5（手での確かめ）を行う（利用者が行う）

---

## Phase 7: PR #22 のレビューへの対応

- [X] T018 つなぎの表示の始まりと終わりを、値だけでなく書き込みの元で決める（FR-1103・FR-1104、research.md の R1104・R1105）: `src/data/outbox.js` の deps の `serverRolls` をやめ、送信中の op と `echoSeen`（送信中にその書き込みが `mine` で届いたか）で置くかを決める。`observe(docId, rolls, { mine })` で、ほかの端末の更新は前に書いた値と同じでも終える。`src/data/session.js` は `updatedBy` と自分の uid で `mine` を決める。`tests/unit/outbox.test.js` に、「1 つ戻す」・送信中にほかの端末の値が届いたとき・ほかの端末が前の値に戻したとき・前の自分の値が送信中に遅れて届いたときのテストを足す（前のコードで 3 件が落ちることを確かめた）

- [X] T019 2 回目のレビュー（同じ並びの値が繰り返されると、値の比べでは新旧を取り違える）に対応する: 書き込みの新旧を `updatedAt` の版で比べる（FR-1103・FR-1104、research.md の R1104・R1105、data-model.md の「つなぎの表示」.base と「届いた版」）。`src/data/event-store.js` に `versionOf` と `ScoreChange.version`、`src/data/firestore-sender.js` は書く前の版を `base` として返す、`src/data/outbox.js` は `earlier`・`mine`・`echoSeen` をやめて `base` と `latestSeen` で決める、`src/data/session.js` は `observe(docId, version)`。`tests/unit/outbox.test.js` を版で書き直し（[7]・[7,2]・戻しの [7] のあと前の更新が遅れて届く順を足した。前のコードで 5 件が落ちた）、`tests/e2e/rapid-input.spec.js` に「書き終えたら 30 秒を待たずにつなぎの表示が終わる」を足す

- [X] T020 3 回目のレビュー（`updatedAt` はミリ秒の精度で、同じドキュメントへの書き込みが違う時刻になる保証が無い）に対応する: Firestore の `REQUEST_TIME` の定めを research.md の R1104 に出典とともに書き、spec.md の Assumptions と FR-1103 に、同じ版のときの扱い（値がつなぎの表示と同じなら終え、違えば続ける）と最悪の場合（この書き込みの値を最大 30 秒）を書く。`src/data/outbox.js` の `observe(docId, version, rolls)` に同じ版の扱いを足し、`src/data/session.js` から値も渡す。`tests/unit/outbox.test.js` に同じ版のテストを足す

- [X] T021 4 回目のレビュー（同じ版で値も同じなら終える、とすると、同じミリ秒の前の書き込みで終えて戻る）に対応する: `src/data/outbox.js` の `observe(docId, version)` から同じ版の分岐を外し、版が `base` より新しいときだけ終える。`src/data/session.js` は値を渡さない。`tests/unit/outbox.test.js` の同じ版のテストを、指摘の順（[7]・[7,2] が同じ版、そのあと戻しの [7]）で戻らないことに置き換える。spec.md の Assumptions・FR-1103、research.md の R1104・R1105、data-model.md、contracts に、残る誤り（同じドキュメントへ 1 ミリ秒に 3 つの書き込み）と最悪の場合を書く

---

## Dependencies & Execution Order

- Phase 1 → Phase 3（US1）→ Phase 4（US2）→ Phase 5（US3）→ Phase 6
- US2 は US1 の `settling` と `observe` に足すので、US1 のあと。US3 は US1・US2 の両方を直したあとに確かめる
- T002 と T003 は別のファイルなので並べてよい。T005 → T006 → T007 の順（T007 が T005・T006 の API を使う）
- T014 と T015 は別のファイルなので並べてよい

## Parallel Example: User Story 1

```text
T002 tests/unit/outbox.test.js（つなぎの表示の始まり）
T003 tests/e2e/rapid-input.spec.js（書けた瞬間にキーを送る）
```

## Implementation Strategy

1. US1（T001〜T008）で、投球が消える・無視される不具合を直す（MVP）
2. US2（T009〜T011）で、終え方と既存のふるまいとの関わりを spec のとおりにする
3. US3（T012〜T013）で、安定したことと所要時間を確かめる
4. 記録（T014〜T017）
