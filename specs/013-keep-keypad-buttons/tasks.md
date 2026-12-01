---

description: "Task list for 013-keep-keypad-buttons"
---

# Tasks: 入力パッドのボタンを押している途中に描き直されても、入力を失わない

**Input**: Design documents from `/specs/013-keep-keypad-buttons/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/keypad.md、quickstart.md

**Tests**: 画面のテスト（`tests/e2e/keypad-redraw.spec.js`。FR-1207）とユニットテスト（`tests/unit/keypad.test.js`。FR-1203）を、
各ストーリーで先に書き、いまのコードで失敗することを確かめてから直す（憲章 III の書き方に合わせる）。retries と待ちは足さない（FR-1208）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1〜US3)

---

## Phase 1: Setup

- [X] T001 `src/ui/views/input.js`（`render` の `setChildren(head, …)`・`setChildren(body, …)` と、`doRoll`・`doUndo`・`onSelect`・`gameTabs`・`rankingView` の描き直し）、`src/ui/components/keypad.js`、`src/ui/components/mark-icon.js`、`src/ui/views/admin-correction.js`（`keypad()` の使い方）、`tests/e2e/rapid-input.spec.js`（ページから `/src/data/session.js` を `import()` する形）、`tests/e2e/conflict.spec.js`（2 つ目のブラウザーの文脈の作り方）、`tests/e2e/fixtures.js` を読み、直す所とテストの置き場所を決める（research.md の R1201〜R1206、contracts/keypad.md）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 入力パッドの状態の計算（純粋な関数）と、絵の種類を要素を替えずに替える部品。US1・US2 の両方が使う（R1202・R1203）。
データ、送信待ちリスト、ルールは変えない（FR-1206）。

- [X] T002 [P] `tests/unit/keypad.test.js` を足す（contracts/keypad.md の `keypadState`。DOM に頼らない）: (a) 1 投目（`maxPins: 10`）は 0〜9 がすべて押せ、まとめたボタンはストライク（`pins: 10`・`mark: 'X'`・`label: 'ストライク（10 本）'`）、(b) 残り 3 本は 0〜2 だけ押せ、スペア（`pins: 3`・`mark: '/'`・`label: 'スペア（3 本）'`）、(c) `next: null`・`next.done`・`disabled: true` では入力のボタンがすべて押せず、まとめたボタンはストライクの形、(d) `canUndo` と `disabled` による「1 つ戻す」、(e) 残り 3 本のあとに 1 投目の入力で呼ぶとストライクとすべて押せる形に戻る（前の結果に頼らない。US2 のシナリオ 1・2、FR-1203）。いまのコードで `keypadState` が無いので落ちることを確かめる
- [X] T003 `src/ui/components/keypad.js` に純粋な関数 `keypadState({ next, canUndo, disabled })` を足して export する（contracts/keypad.md。今の `keypad()` の規則と同じ）。T002 が通ることを確かめる
- [X] T004 [P] `src/ui/components/mark-icon.js` に `setMarkKind(svg, kind)` を足し（`data-icon` とパスの `d` を書き換える。知らない `kind` は投げる）、`markIcon(kind)` はそれを使う形にする（R1203。`createElementNS` のまま、`innerHTML` を使わない。作る絵は今と同じ）

**Checkpoint**: `npm run test:unit` が通る（`mark-icon.test.js` を含む）

---

## Phase 3: User Story 1 - 押している途中に画面が更新されても、押した投球が記録される (Priority: P1) 🎯 MVP

**Goal**: 押してから離すまでの間に描き直しが入っても、押したボタンが DOM に残り、離したときに入力が 1 回だけ行われる

**Independent Test**: 押下と離すの間に `store.refresh()` を入れる画面のテストで、数字・スペア・ストライク・「1 つ戻す」・続けた数投が記録される（quickstart.md の 2）

### Tests for User Story 1（先に書き、失敗を確かめる）

- [X] T005 [US1] `tests/e2e/keypad-redraw.spec.js` を足す（research.md の R1206）: ボタンの真ん中に `page.mouse.move` → `page.mouse.down()` → ページで `getSession(eventId).store.refresh()`（その前に `[data-testid="pad-head"]` に印の属性を付け、あとで印が無いことで描き直しが起きたことを確かめる。押したボタンの要素が `refresh` の前後で同じことも `page.evaluate` で比べる。FR-1201）→ `page.mouse.up()`。確かめる操作: (a) 1 投目の「5」で、見出しが 2 投目に進み、サーバーの `rolls` が `[5]`、(b) 1 投目 5 のあとのスペアで `[5, 5]`、(c) 1 投目のストライクで `[10]` と次の人に進む、(d) 入力のあとの「1 つ戻す」で、その投球が取り消される、(e) 3 人の 1 フレーム目を続けて（毎回、押下と離すの間に描き直し）入力し、各人の `rolls` がずれない（US1 のシナリオ 1〜5）。`fixtures.js` の `seedEvent`・`readScore`・`threePlayersOneLane` を使う。3 端末（iphone-se・ipad-portrait・ipad-landscape）で動く（`playwright.config.js` は変えない）
- [X] T006 [US1] T005 を、いまのコードで `npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test keypad-redraw --project=iphone-se --project=ipad-portrait --project=ipad-landscape"` で動かし、(a)〜(e) が押した投球が記録されずに落ちることを確かめ、結果を `specs/013-keep-keypad-buttons/loop-log.md` に書く（SC-1201、US3 のシナリオ 1）

### Implementation for User Story 1

- [X] T007 [US1] `src/ui/components/keypad.js` に `createKeypad({ onPins, onUndo })` を足す（contracts/keypad.md）: ボタン（0〜9、まとめたボタン（絵と名前の `span`）、「1 つ戻す」）を 1 回だけ作り、`{ el, update(p) }` を返す。`update` は `keypadState(p)`（T003）の結果を今の要素に書くだけにする: `disabled`、まとめたボタンの `data-pins`・`data-mark`・`aria-label`、絵の種類（`setMarkKind`。T004）、名前の `span` の `textContent`（`MARK_NAMES[kind]`）。要素を足し引き・置き換えしない。まとめたボタンの `onclick` は、最後の `update` の本数で `onPins` を呼ぶ（R1204）。今の `keypad(p)` は `createKeypad(p)` に `update(p)` して `el` を返す形にする（`admin-correction.js` は変えない。R1205）
- [X] T008 [US1] `src/ui/views/input.js` の `render` を、レーンの表示の骨組み（「レーンを変える」の行、ゲームの番号の枠、スコア表の枠、`.pad`（見出しの枠・`createKeypad` の `el`・キーボードの説明）、順位の枠）を `inputView` の中で 1 回だけ作り、骨組みが `body` に無いときだけ `setChildren(body, 骨組み)` で入れ、各枠の中身を `setChildren()` で入れ替え、`keypad.update({ next, canUndo, disabled })` を呼ぶ形にする（R1201、contracts/keypad.md の「入力画面」）。読み込み中・見つからない・レーンを選ぶ画面は今のまま `setChildren(body, …)`。要素の並び・クラス・属性・文字は今と同じにする（FR-1205）。`doRoll` のあとの合計の強調と `scrollToCurrent` は今のまま
- [X] T009 [US1] T005 が 3 端末で通ることを確かめる（quickstart.md の 2）

**Checkpoint**: 押している途中の描き直しで、数字・ストライク・スペア・「1 つ戻す」を失わない

---

## Phase 4: User Story 2 - 入力パッドの見た目とふるまいは、これまでと変わらない (Priority: P1)

**Goal**: ボタンを使い回しても、押せるか・印・名前・読み上げの名前が、毎回今の状態に合う。絵は要素を替えずに種類だけ替える（状態の計算と絵の部品は Phase 2）

**Independent Test**: `keypadState` のユニットテスト（T002）と、絵の上を押すテスト（T010）と、既存の `input-lane`・`mark-icons` の画面のテストが通る

- [X] T010 [US2] `tests/e2e/keypad-redraw.spec.js` に足す（FR-1207、R1206）: 1 投目でまとめたボタンの絵（`svg`）の真ん中に `page.mouse.down()` したまま、2 つ目のブラウザーの文脈（`conflict.spec.js` と同じ形）で同じ人の 1 投目「5」を入力し、押している側の見出しが 2 投目（残り 5 本）に変わるのを `expect` で待ってから `page.mouse.up()` する。押した側のサーバーの `rolls` が `[5, 5]`（離した時点の状態でスペア。FR-1204）になり、絵の要素が描き直しの前後で同じことを確かめる。T007・T008 の前のコード（`git stash` などで戻す）で落ちることと、T008 のあとのコードで通ることを確かめ、結果を `specs/013-keep-keypad-buttons/loop-log.md` に書く
- [X] T011 [US2] 見た目とふるまいが変わらないことを確かめる: `npm run test:unit` と、`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test input-lane mark-icons rapid-input conflict realtime offline-sync connection-wait auth-config-error edit-game no-null-text a11y-theme"`（SC-1202・SC-1204）

**Checkpoint**: 入力パッドの見た目と状態の反映は今と同じ

---

## Phase 5: User Story 3 - 画面のテストが、押している途中の描き直しを確かめる (Priority: P2)

**Goal**: 足したテストが直す前に落ち、直したあとに通ることが記録に残り、繰り返しでも落ちない

**Independent Test**: quickstart.md の 3・4

- [X] T012 [US3] `input-lane` と `keypad-redraw` を 3 端末 × `--repeat-each=72`（`input-lane` は 216 回）で動かし、失敗が 0 であることを確かめる（quickstart.md の 3。SC-1203）。件数と所要時間を `specs/013-keep-keypad-buttons/loop-log.md` に書く。`playwright.config.js` に `retries` が無いことを確かめる（FR-1208）。ほかの原因の失敗が見つかったら、原因を確かめてから直す（待ちや retries は足さない）
- [X] T013 [US3] `time npm run test:e2e` で全体を動かし、所要時間と件数（通過・失敗・スキップ）を `specs/013-keep-keypad-buttons/loop-log.md` に書く（SC-1202）

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T014 [P] `CLAUDE.md` を直す: 「現在の状態」に 013 を足し、残りの手での確かめに 013 の T016 を足す。「実装で気をつけること」に、入力画面の入力パッドは `createKeypad` で 1 回だけ作り、描き直しでは `update` で今の状態を書く（ボタンとその祖先を DOM から外さない。013 の Issue #23）を足す
- [X] T015 `npm run test:unit` と `npm run test:rules` を通す（T013 で `test:e2e` は通っている。T014 のあとにコードを変えたら、`test:e2e` ももう一度通す）
- [ ] T016 quickstart.md の 5（本物の端末での手での確かめ）を行う（利用者が行う）

---

## Dependencies & Execution Order

- T001 → Phase 2（T002 → T003。T004 は T002・T003 と並べてよい）→ US1
- US1: T005 → T006 → T007（T003・T004 のあと）→ T008 → T009
- US2: T010 は T005 と同じファイルなので T005 のあと（落ちることの確かめは T007・T008 の前のコードで行う）。T011 は T009・T010 のあと
- US3（T012・T013）は US1・US2 のあと
- T014 は T011 のあといつでも。T015 は最後。T016 は利用者

## Parallel Example: Phase 2

```text
T002 tests/unit/keypad.test.js
T004 src/ui/components/mark-icon.js
```

## Implementation Strategy

1. Phase 2（T002〜T004）で、状態の計算を純粋な関数にし、絵を要素を替えずに替える部品を作る
2. MVP: US1（T005〜T009）。押している途中の描き直しで入力を失わない
3. US2（T010・T011）で、絵の上を押す場合と、見た目が変わらないことを確かめる
4. US3（T012・T013）で繰り返しと全体の時間を記録する
5. 仕上げ（T014〜T016）
