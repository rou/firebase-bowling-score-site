---

description: "Task list for 010-keypad-mark-labels"
---

# Tasks: ストライク・スペアを、絵と名前でわかるようにする（入力パッドとスコア表）

**Input**: Design documents from `/specs/010-keypad-mark-labels/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/mark-icons.md、quickstart.md

**Tests**: 画面の部品の DOM に頼らない関数（`markKind`）は unit で、テストを先に書いて失敗を確かめてから作る（憲章 III の書き方に合わせる）。
画面は Playwright の画面のテスト（全端末）で確かめる（FR-914）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1〜US4)

---

## Phase 1: Setup

- [ ] T001 `src/ui/components/keypad.js`・`src/ui/components/scoresheet.js`・`src/ui/views/viewer.js`・`src/ui/views/input.js`・`src/styles/layout.css`（`.keys`・`.fr .mk`）と、`X`・`/` の文字を確かめている画面のテスト（`grep -rn "toHaveText('X')\|toHaveText('/')\|\.mk')).toHaveText" tests/e2e`）を読み、直す所を決める（research.md の R906）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: ボタン・マス・凡例が共有する絵の部品（contracts/mark-icons.md）

- [ ] T002 `tests/unit/mark-icon.test.js` を書く: data-model.md の 1 の表の各行（`X`→`strike`、`/`→`spare`、`-`・`1`〜`9`・`''`→`null`）を `markKind` で確かめる。`npm run test:unit` で失敗を確かめる
- [ ] T003 `src/ui/components/mark-icon.js` に `markKind(mark)` を作り、T002 を通す
- [ ] T004 `src/ui/components/mark-icon.js` に `markIcon(kind)` を作る: `createElementNS` で `svg`（`viewBox="0 0 24 24"`、`class="mark-icon"`、`data-icon`、`aria-hidden="true"`、`focusable="false"`）と、定数のパスの `path`（`fill: currentColor`）。ストライクは 5 つの角の星、スペアは左下・右下・右上の直角三角形（research.md の R901・R902）。ほかの値は例外。`innerHTML` は使わない
- [ ] T005 `src/styles/layout.css` に `.mark-icon`（`display: inline-block; width/height: 1em` などの既定と、`fill: currentColor`）を足す

**Checkpoint**: 絵の部品ができ、unit が通る

---

## Phase 3: User Story 1 - ボタンの意味が、絵と文字でわかる (Priority: P1) 🎯 MVP

**Goal**: 兼ねたボタンに、ストライク・スペアの絵と名前を 2 段で出す

**Independent Test**: 入力画面の 1 投目・2 投目・10 フレーム目で、ボタンの絵と名前と `data-mark` を確かめる

- [ ] T006 [US1] `tests/e2e/mark-icons.spec.js` を作り、ボタンのテストを書く: 1 投目は `data-mark="X"`・`.mark-icon[data-icon="strike"]`・`.big-label` が「ストライク」・`aria-label` が「ストライク（10 本）」、7 本のあとは `/`・`spare`・「スペア」・「スペア（3 本）」、10 フレーム目のストライクのあとは 1 投目と同じ。押すと記録される本数が今と同じ（data-model.md の 2、FR-902〜FR-906）
- [ ] T007 [US1] `src/ui/components/keypad.js` の兼ねたボタンの中身を `markIcon(kind)` と `el('span', { class: 'big-label' }, 名前)` に変える。`kind` と `data-mark` と `aria-label` は data-model.md の 2 の表どおり（押せる条件・`data-pins`・`onclick` は変えない）
- [ ] T008 [US1] `src/styles/layout.css` の `.keys button.big` を縦の flex（中央そろえ、`gap` 2〜4px、左右の余白 2px）にし、`.big .mark-icon`（26px、`max-height: 700px` で 22px）と `.big-label`（12px、`line-height: 1.1`、`white-space: nowrap`。research.md の R903、contracts M4）を足す
- [ ] T009 [US1] `tests/e2e/input-lane.spec.js` の `toHaveText('X')`・`toHaveText('/')` を、`toHaveAttribute('data-mark', …)` と `.big-label` の文字の確かめに直す（R906）

**Checkpoint**: ボタンが絵＋名前になり、入力のテストが通る

---

## Phase 4: User Story 2 - スコア表でも、絵でわかる (Priority: P1)

**Goal**: マスのストライク・スペアを絵にし、凡例を置き、読み上げを名前にする

**Independent Test**: ストライク・スペア・0 本・数字の入ったゲームの閲覧と入力の表で、マスと凡例と読み上げを確かめる

- [ ] T010 [US2] `tests/e2e/mark-icons.spec.js` にマスと凡例のテストを足す: `rolls` に `[10, 5, 5, 0, 3, …, 10, 10, 10]` のようなゲームを用意し、ストライク・スペアの `span.mk` に `data-mark` と絵があって文字が空、`-` と数字は文字のまま（data-model.md の 1・3）。`td` の `aria-label` が「1 フレーム: ストライク、累計 …」「2 フレーム: 5 スペア、累計 …」（FR-908）。閲覧はレーンが 2 つでも `.mark-legend` が画面に 1 つ、入力は表のすぐ下に 1 つ、まだ始まっていないゲームでは 0 個、幹事の修正の画面では 0 個で、マスは絵（FR-907・FR-909、contracts M3）
- [ ] T011 [US2] `src/ui/components/scoresheet.js` で、`frameMarks` の各記号に `data-mark` を付け、`markKind` が `strike`・`spare` のときは文字の代わりに `markIcon` を入れる。`td` の `aria-label` は、記号を data-model.md の 1 の「読み上げ」に置き換えて作る（R904）。`src/score/bowling.js` は変えない
- [ ] T012 [US2] `src/styles/layout.css` に `.fr .mk .mark-icon`（18px、縦の中央）を足す。マスの大きさ（24×26px）は変えない
- [ ] T013 [US2] `src/ui/components/mark-icon.js` に `markLegend()` を作る（3 つの組。絵は `aria-hidden`、組の中は折り返さない。research.md の R905）。`src/styles/layout.css` に `.mark-legend`（16px、`--ink`、絵 18px、組の間で折り返す）を足す
- [ ] T014 [US2] `src/ui/views/viewer.js` で、表がある（`groups` が 1 つ以上）ときだけ、`data-testid="sheets"` の表の並びのあとに `markLegend()` を 1 つ入れる。`src/ui/views/input.js` で、`entries` があるときだけ、スコア表のすぐ下（パッドの上）に 1 つ入れる。`setChildren`・`el()` の決まり（null は飛ばす）に従う
- [ ] T015 [US2] `tests/e2e/viewer-layout.spec.js`（10 フレーム目の `['X', '8', '1']`、ボーナス待ちの `['', 'X']`・`['-', '/']`）と `tests/e2e/offline-sync.spec.js`（`['', 'X']`）の `.mk` の文字の確かめを、`data-mark` の並びの確かめに直す。10 フレーム目の文字の大きさの確かめ（16px 以上）は、数字のマスで行う

**Checkpoint**: 表が絵になり、凡例が出て、表のテストが通る

---

## Phase 5: User Story 3 - 押せないときも、何のボタンかわかる (Priority: P2)

**Goal**: 押せないときは、ストライクの絵と名前を押せない見た目で出す

**Independent Test**: 全員が終わったゲームと編集期間の終わったイベントの入力画面で、ボタンを確かめる

- [ ] T016 [US3] `tests/e2e/mark-icons.spec.js` に、押せないとき（全員が投げ終わったゲーム、`writableUntil` が過去のイベント）のボタンのテストを足す: `disabled`、`data-mark="X"`、`strike`、「ストライク」、`aria-label` が「ストライク（10 本）」（data-model.md の 2、FR-904・FR-906）
- [ ] T017 [US3] T007 の `keypad.js` で、押せないときの `data-mark` と `aria-label` が `X`・「ストライク（10 本）」になることを確かめる（今は `/`・「スペア（0 本）」になることがある。data-model.md の 2 の注）。T016 を通す

**Checkpoint**: 押せないときの表示がそろう

---

## Phase 6: User Story 4 - 小さな画面でも崩れず、ライトとダークで読める (Priority: P1)

**Goal**: 全端末で枠に収まり、両テーマで読める

**Independent Test**: 画面のテストの 5 つの端末で、収まりと対比を確かめる

- [ ] T018 [US4] `tests/e2e/mark-icons.spec.js` に収まりのテストを足す: ボタンの `.mark-icon` と `.big-label` の箱がボタンの箱の中、`.big-label` の高さが 1 行分（文字の大きさの 1.5 倍未満）、ボタンの高さ 44px 以上、10 フレーム目がストライク 3 つのマスの絵がマスの箱の中、凡例が画面の幅の中、`document.documentElement.scrollWidth` が `clientWidth` 以下（FR-910、R906）。全端末（`playwright.config.js` の 5 つ）で動かす
- [ ] T019 [US4] `tests/e2e/a11y-theme.spec.js` を、凡例とボタンの名前が出た画面のまま、ライトとダークで動かし、文字の対比の確かめに引っかからないことを確かめる。あわせて `tests/e2e/mark-icons.spec.js` に、ボタン・マス（入力中のマスと選ばれた行を含む）・凡例の `.mark-icon` の塗りの色と、その下の背景の色の対比が、ライトとダークの両方で 3:1 以上（文字でない図形の目安）であることのテストを足す（落ちたら `layout.css` の色を、contracts M5 の組み合わせに直す。FR-911、Edge Cases の「入力中のマスと選ばれた行」）

**Checkpoint**: 全端末と両テーマで通る

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T020 [P] `grep -rn "innerHTML" src` が `src/ui/components/qr.js` の 1 か所だけで、`git diff --name-only main -- src/score prototype firestore.rules` が空であることを確かめる（FR-912・FR-913）
- [ ] T021 [P] `CLAUDE.md` の「現在の状態」に 010 を足す（残りは 010 の tasks.md の T023）。「実装で気をつけること」に、ストライク・スペアの絵は `src/ui/components/mark-icon.js` の `markIcon()` で描く（`createElementNS`、`innerHTML` を使わない）を 1 行足す
- [ ] T022 `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` を通す（SC-904・SC-905）
- [ ] T023 quickstart.md の「手での確認」の 1〜5 を、幅 360px・iPhone SE、ライトとダークで行う（手で。人の目で絵の形と読みやすさを確かめる）

---

## Dependencies & Execution Order

- Phase 1 → Phase 2（T002 → T003 → T004 → T005）→ Phase 3〜6 → Phase 7
- US1（T006〜T009）と US2（T010〜T015）は、`layout.css` と `mark-icons.spec.js` を両方触るので、同じファイルの所は順に行う。US3 は T007 のあと、US4 は US1・US2 のあと
- T023 は人の手が要る

## Parallel Example

```text
# Phase 2 のあと:
T011（scoresheet.js）と T013 の部品（mark-icon.js）は別のファイル
T020・T021 は、いつでも
```

## Implementation Strategy

- MVP: Phase 1・2 と US1（ボタンが絵＋名前）
- 次に US2（表と凡例）、US3（押せないとき）、US4（収まりとテーマ）、Polish
