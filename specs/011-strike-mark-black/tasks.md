---

description: "Task list for 011-strike-mark-black"
---

# Tasks: ストライクの絵を手書きの記録用紙の形にし、ストライク・スペアを黒で示す

**Input**: Design documents from `/specs/011-strike-mark-black/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/mark-icons.md、quickstart.md

**Tests**: 画面のテスト（Playwright、全端末）で、形と色と兼ねたボタンの見た目を確かめる（FR-1009）。各ストーリーで、テストを先に書いて
いまのコードで失敗することを確かめてから直す（憲章 III の書き方に合わせる）。unit は足さない（plan.md の Testing）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1〜US3)

---

## Phase 1: Setup

- [X] T001 `src/ui/components/mark-icon.js`（`PATHS`）、`src/styles/layout.css`（`.fr .mk.hit`・`.mark-legend-item`・`.keys button.big`）、`tests/e2e/mark-icons.spec.js`（`expectBig`・対比 3:1・収まりのテスト）を読み、直す所と足すテストの置き場所を決める（research.md の R1001〜R1004）

---

## Phase 2: Foundational (Blocking Prerequisites)

なし（新しい部品は作らない。010 の `markIcon()` をそのまま使う）。

---

## Phase 3: User Story 1 - ストライクが、見慣れた記録用紙の印で出る (Priority: P1) 🎯 MVP

**Goal**: ストライクの絵を、左右の 2 つの三角（外枠なし）にする。スペアは変えない

**Independent Test**: スコア表・入力パッド・凡例のストライクの絵が新しい形で、スペアの絵が今の形であることを、塗りの中・外の点で確かめる

### Tests for User Story 1

- [X] T002 [US1] `tests/e2e/mark-icons.spec.js` に形のテストを足す: 閲覧のスコア表・幹事の修正の画面のスコア表・入力パッドの兼ねたボタン（1 投目）・凡例のそれぞれで、`svg.mark-icon[data-icon="strike"] path` の `isPointInFill(new DOMPoint(x, y))` が data-model.md の 1 の `strike` の「塗りの中の点」で true、「塗りの外の点」で false。`spare` も同じく data-model.md の 1 の点で確かめる（research.md の R1004）。`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test mark-icons --project=w360"` で、ストライクの (12,5) が塗りの中になって失敗することを確かめる

### Implementation for User Story 1

- [X] T003 [US1] `src/ui/components/mark-icon.js` の `PATHS.strike` を data-model.md の 1 の `strike` のパスにし、冒頭のコメントの「ストライクは星」を「ストライクは左右の 2 つの三角（手書きの記録用紙の形。011 の R1001）」に直す（contracts/mark-icons.md の M4'）。T002 を通す

**Checkpoint**: 新しい形のストライクが、3 か所で出る

---

## Phase 4: User Story 2 - ストライク・スペアが黒で出る (Priority: P1)

**Goal**: マスと凡例の印を文字の色にし、兼ねたボタンを 0〜9 と同じ見た目にする

**Independent Test**: ライトとダークで、マスの絵の色が同じ表の数字の色と、凡例の絵と `-` が凡例の文字の色と、兼ねたボタンの背景・枠・文字の色が 0〜9 のボタンと同じであることを確かめる

### Tests for User Story 2

- [X] T004 [US2] `tests/e2e/mark-icons.spec.js` に色のテストを足す（`light`・`dark` の両方。research.md の R1004、data-model.md の 2）: (a) 閲覧・入力・幹事の修正のスコア表で、ストライク・スペアのマスの `.mark-icon` の `fill` が、同じ表の数字のマス（`.mk[data-mark="5"]` など）の `color` と同じ。(b) 凡例の 2 つの絵の `fill` と `.mark-legend-dash` の `color` が、`.mark-legend` の `color` と同じ。(c) 押せるときの `.keys button.big` の `background-color`・`border-color`・`color` が、押せる `button[data-pins="1"]` と同じ。(d) 押せないときの `.big` の `opacity` が、押せない数字のボタンと同じ。`--project=w360` で (a)〜(c) が失敗することを確かめる

### Implementation for User Story 2

- [X] T005 [US2] `src/styles/layout.css` の `.fr .mk.hit { color: var(--accent); }` を消す（`.hit` の class は `scoresheet.js` に残す）。凡例の `.mark-legend-item .mark-icon` と `.mark-legend-item .mark-legend-dash` から `color: var(--accent)` を消す（research.md の R1002、contracts/mark-icons.md の M5'）
- [X] T006 [US2] `src/styles/layout.css` の `.keys button.big { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }` を消す。2 段の並びの規則（`display: flex` など）と `.big .mark-icon`・`.big-label` の大きさは残す（research.md の R1003、spec の FR-1004a）。T004 を通す
- [X] T007 [P] [US2] `src/styles/theme.css` の冒頭の対比の記録の「accent-ink / accent（強調ボタンの文字）」の説明を、いまの使い道（`.btn-primary` など）に合わせて直す（値は変えない。research.md の R1003）

**Checkpoint**: ライトとダークで、印が文字の色になり、兼ねたボタンが 0〜9 と同じ見た目になる

---

## Phase 5: User Story 3 - 小さな画面でも新しい印が見分けられる (Priority: P2)

**Goal**: 新しい形と色で、全端末で収まり、対比 3:1 以上

**Independent Test**: 既存の収まり・対比のテストと、T002・T004 を、全端末で通す

- [X] T008 [US3] `tests/e2e/mark-icons.spec.js` の既存の収まりのテスト（10 フレーム目のストライク 3 つ、兼ねたボタンの絵と名前、凡例）と対比 3:1 のテストを、全端末（`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test mark-icons"`）で通す。落ちたら、大きさを変えずに直せる所（パスの余白など）を直し、data-model.md の 1 も同じに直す（FR-1006・FR-1005）

**Checkpoint**: 全端末で収まり、見分けられる

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T009 [P] `CLAUDE.md` の「現在の状態」に 011（Issue #19）を足し、残りの手での確認に 011 の T012 を足す。「ストライク・スペアを、形で見分けられる絵（星・三角）」の「星」を、いまの形（左右の三角）に合わせて直す
- [X] T010 `npm run test:unit` と `npm run test:rules` を通す
- [X] T011 `npm run test:e2e` を全端末で通す（`a11y-theme`・`input-lane`・`viewer-layout`・`offline-sync`・`edit-game` を含む）。`grep -rn "innerHTML" src` が `src/ui/components/qr.js` の 1 か所だけであることも確かめる
- [ ] T012 quickstart.md の「手での確認」の 1〜6 を、幅 360px・iPhone SE、ライトとダークで行う（利用者が行う。自動のテストの外）

---

## Dependencies & Execution Order

- Phase 1 → US1（T002 → T003）と US2（T004 → T005 → T006）は、別々に進められる（同じテストのファイルを触るので、T002 と T004 は順に書く）
- US3（T008）は、US1 と US2 のあと
- Polish の T009・T007 はいつでも。T010・T011 は最後。T012 は実装のあとに利用者が行う

## Parallel Example

```text
T007（theme.css のコメント）と T009（CLAUDE.md）は、ほかと別のファイルなので並べて進められる
```

## Implementation Strategy

- MVP は US1（形を変える）。次に US2（色）。US3 は確かめ。
- データ・ルール・`src/score/`・`keypad.js`・`scoresheet.js` の組み立ては変えない（plan.md の Structure Decision）。
