---

description: "Task list for 007-compact-header"
---

# Tasks: 上部の表示を整理する（幹事・参加用 QR をフッターへ、ゲームの切り替えを数字だけに）

**Input**: Design documents from `/specs/007-compact-header/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-header-footer.md

**Tests**: 書く。spec の FR-611 が新しいふるまいの画面のテストを求めている。憲章 III の進め方に合わせ、画面のテストを先に書き、
失敗を確かめてから実装する。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**データの制約**: 保存するデータは変えない（data-model.md）。制約のあるフィールドは無い。

**ストーリーの順**: US1 と US2 はどちらも P1。US1 で上部から「幹事」「参加用 QR」を外す前に、行き先のフッターが要るので、
US2（フッター）を先に行う。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1〜US4)

---

## Phase 1: Setup

**Purpose**: 変える前の状態を確かめる

- [X] T001 変える前に `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` を実行し、すべて通ることを確かめる（tests/unit/、tests/rules/、tests/e2e/）。通らなければ、ここで止めて報告する

---

## Phase 2: Foundational（すべてのストーリーの前提）

**Purpose**: 新しい画面のテストのファイルと、フッターを置く場所

**⚠️ CRITICAL**: US1〜US4 はこれが終わるまで始めない

- [X] T002 `tests/e2e/compact-header.spec.js` を作り、`tests/e2e/fixtures.js` の `clearAll`・`seedEvent` で、4 ゲーム（`gameCount: 4`）・2 レーン・メンバー 6 人（各レーン 3 人、ゲーム 1 に投球あり）のイベントを作る準備の関数と `beforeEach` を書く（テストの中身は各ストーリーで足す。research.md の R607）
- [X] T003 `index.html` の `<main id="app"></main>` の後に `<footer id="footer" class="pagefoot"></footer>` を足す（中身は空。research.md の R601、contracts/ui-header-footer.md の §2）

**Checkpoint**: 既存の画面のテストが通ったまま（空のフッターは見た目を変えない）

---

## Phase 3: User Story 2 - 「幹事」と「参加用 QR」にフッターから行ける (Priority: P1)

**Goal**: イベントの 4 つの画面の最後に、「幹事」「参加用 QR」の文字のリンクのフッターを出す。今いる画面は `aria-current`・太字・「●」で示す

**Independent Test**: 4 つの画面の最後にフッターの 2 つのリンクがあり、押すとその画面に移り、今いる画面のリンクだけが「今いる画面」になる。トップの画面には出ない

### Tests for User Story 2

- [X] T004 [US2] `tests/e2e/compact-header.spec.js` に、R607 の 2・3・6 のテストを書く: (a) 閲覧・入力（レーンを選ぶ前と後）・幹事・参加用 QR の各画面で、`footer` の中に名前「幹事」「参加用 QR」のリンクがあり、今いる画面のリンクだけに `aria-current="page"` が付く（閲覧・入力では、どちらにも付かない）、(b) 閲覧画面からフッターの「参加用 QR」「幹事」でその画面に移る、(c) トップの画面（`/#/`）と見つからない画面では、`#footer` にリンクが無い、(d) 存在しないイベントの ID の閲覧画面（見つからない）でもフッターのリンクがある。実行して、失敗することを確かめる

### Implementation for User Story 2

- [X] T005 [US2] `src/ui/components/page.js` に `pageFooter(route)` を足す: `route.name` が `viewer`・`input`・`admin`・`share` のときだけ、`<nav aria-label="幹事と共有">` の中に `<a class="footlink">` の「幹事」（`href('admin', { eventId })`）と「参加用 QR」（`href('share', { eventId })`）を `el()` で作って返し、それ以外は `null` を返す。今いる画面のリンクには `aria-current="page"` を付け、先頭に `<span aria-hidden="true">● </span>` を入れる（contracts/ui-header-footer.md の §2、research.md の R604）
- [X] T006 [US2] `src/main.js` の `onRoute` で、`document.getElementById('footer')` の中身を `pageFooter(route)` で置き換える（`null` なら空にする。research.md の R601）
- [X] T007 [P] [US2] `src/styles/layout.css` に `.pagefoot`（上端の線 `--line`、左右の余白は `main` と同じ `max(16px, env(safe-area-inset-left))`、下の余白に `env(safe-area-inset-bottom)`、`max-width: 1280px; margin: 0 auto;`、`position` は付けない）と、`.pagefoot nav`（`display: flex; flex-wrap: wrap; gap: 8px;`）、`.footlink`（`display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 0 12px; font-size: 16px; color: var(--mute);` 下線あり）、`.footlink[aria-current="page"]`（太字、下線なし、`color: var(--ink)`）を足す。`.pagefoot` が空のときは余白も線も出さない（`.pagefoot:empty { display: none; }`）（contracts/ui-header-footer.md の §2）
- [X] T008 [US2] T004 のテストを実行し、通ることを確かめる

- [X] T022 [US2] （実装中に足した。FR-604b、research.md の R609）`tests/e2e/compact-header.spec.js` に、幹事の画面で保存して「保存しました」の通知が出たまま、最後までスクロールしてフッターの「参加用 QR」を押せることと、フッターに「© 2026 rou」があることのテストを書き、失敗を確かめる。そのあと `src/ui/components/page.js` の `pageFooter()` が `<p class="pagefoot-copy">© 2026 rou</p>` も返すようにし（フッターの中身は nav と p の 2 つになるので、`src/main.js` の置き換えも合わせる）、`src/styles/layout.css` の `.pagefoot` の下の余白を `calc(96px + env(safe-area-inset-bottom))` にして `.pagefoot-copy` を足し、テストと `tests/e2e/create-event.spec.js` が通ることを確かめる

**Checkpoint**: フッターから幹事・参加用 QR に移れる（上部の 4 つのボタンはまだ残っている）

---

## Phase 4: User Story 1 - スマホでスコア表や入力パッドに使える高さが増える (Priority: P1) 🎯 MVP

**Goal**: 上部のナビゲーションを 2 つにし、ゲームの切り替えを「ゲーム:」＋番号のボタンにして、上部の高さを減らす

**Independent Test**: 幅 360px と iPhone SE で、上部のボタンが 2 つで 1 行、4 ゲームの切り替えが 1 行、ページ全体が横にずれない

### Tests for User Story 1

- [X] T009 [US1] `tests/e2e/compact-header.spec.js` に、R607 の 1 と 4 の並びのテストを書く: (a) 4 つの画面で、`header nav` のリンクが「スコアを見る」「入力する」の 2 つだけで、上端の位置が同じ（1 行）、(b) 幹事・参加用 QR の画面では、上部の 2 つのリンクに `aria-current` が無い、(c) 閲覧画面で、名前「ゲーム 1」〜「ゲーム 4」のボタンの上端の位置が同じ（1 行）で、見える文字が番号だけ、(d) ページの横幅（`document.documentElement.scrollWidth`）が画面の幅を超えない。実行して、失敗することを確かめる

### Implementation for User Story 1

- [X] T010 [US1] `src/ui/components/page.js` の `pageHeader()` から「幹事」と「参加用 QR」のリンクを外し、「スコアを見る」「入力する」の 2 つにする（今いる画面の `aria-current`・`aria-pressed` の付け方は変えない。research.md の R605、contracts/ui-header-footer.md の §1）
- [X] T011 [US1] `src/ui/components/page.js` の `gameTabs()` を、`<span class="seg-label" aria-hidden="true">ゲーム:</span>` と、見える文字が番号だけで `aria-label="ゲーム n"` の `<button class="btn seg-num">` の並びにする（`role="group"`・`aria-label="ゲーム"`・`aria-pressed`・`onSelect` は変えない。research.md の R606、contracts/ui-header-footer.md の §3）
- [X] T012 [P] [US1] `src/styles/layout.css` の `.seg` に `align-items: center` を足し、`.seg-label`（16px、`--ink`、ボタンと縦の中央をそろえる）と `.seg-num`（`min-width: 44px; padding: 0 8px; justify-content: center; font-variant-numeric: tabular-nums;`）を足す（contracts/ui-header-footer.md の §3）
- [X] T013 [US1] T009 のテストと、既存の `tests/e2e/create-event.spec.js`・`tests/e2e/edit-game.spec.js`・`tests/e2e/connection-wait.spec.js`（名前「ゲーム n」のボタンと名前「参加用 QR」のリンクを探す所）を、探し方を変えずに実行し、通ることを確かめる（FR-611）

**Checkpoint**: US1 と US2 がそろい、Issue の目的（上部の高さを減らす）を満たす

---

## Phase 5: User Story 3 - 入力画面でフッターと入力パッドがぶつからない (Priority: P1)

**Goal**: 入力画面で、スクロールの途中ではパッドが画面の下に見え、最後まで行くとパッドの下にフッターが出る

**Independent Test**: 入力画面で、途中ではパッドが見えフッターと重ならず、最後ではフッターの上端がパッドの下端より下（幅 360px・iPhone SE・iPad の縦と横）

### Tests for User Story 3

- [X] T014 [US3] `tests/e2e/compact-header.spec.js` に、R607 の 5 のテストを書く: 入力画面（`/#/e/{id}/input/l1`）で、(a) ページの最上部では、`.pad` の箱が画面の中にあり、`#footer` の箱と重ならない、(b) 最後までスクロールすると、`#footer` の上端が `.pad` の下端以上で、フッターの「幹事」のリンクと `.pad` のキーが重ならない、(c) 最後までスクロールしたまま、`#toasts` の `bottom` の値が変更の前と同じ（`0px`。research.md の R603）。テストの実行ですべてのプロジェクト（iPhone SE、iPad 縦・横、幅 360px・768px）を対象にする。実行して結果を確かめる（R602 のとおり CSS の追加なしで通るなら、そのまま通ってよい）

### Implementation for User Story 3

- [X] T015 [US3] T014 が通らないプロジェクトがあれば、`src/styles/layout.css` の `.pad`・`.pagefoot` の余白か重なりの順を直す（`.pagefoot` に `position: fixed` や `sticky` を付けない。research.md の R602）。通っていれば何もしない

**Checkpoint**: 入力パッドとフッターがどの大きさでも重ならない

---

## Phase 6: User Story 4 - 数字だけのボタンでも、読み上げで意味がわかる (Priority: P2)

**Goal**: 番号のボタンが「ゲーム n」と読まれ、選んでいるボタンが押された状態で伝わる（4 つの使う所すべて）

**Independent Test**: 閲覧・入力・幹事のゲームごとの割り当て・投球の修正で、名前「ゲーム n」のボタンが見つかり、選んでいるボタンだけ `aria-pressed="true"`

### Tests for User Story 4

- [X] T016 [US4] `tests/e2e/compact-header.spec.js` に、閲覧・入力・幹事（ゲームごとの割り当てと投球の修正の 2 か所）のそれぞれで、`role="group"` の名前「ゲーム」の中に名前「ゲーム 1」〜「ゲーム 4」のボタンがあり、選んでいるボタンだけ `aria-pressed="true"`、名前「ゲーム 2」を押すと `aria-pressed` が移ること、「ゲーム:」の文字がボタンではないこと（`getByRole('button', { name: 'ゲーム:' })` が 0 件）を書く。T011 のあとなので、実行して通ることを確かめる（T011 より前に書いた場合は失敗を確かめる）

**Checkpoint**: 4 つの使う所すべてで、読み上げの名前と状態が正しい

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T017 [P] `tests/e2e/a11y-theme.spec.js` の `audit()` のタップ領域の対象（`button, input, select, a.btn, [role="button"]`）に `footer a` を足し、ライトとダークの両方で通ることを確かめる（FR-609、research.md の R607）。通らなければ `src/styles/layout.css` の `.footlink` を直す
- [X] T018 [P] `specs/001-bowling-score-sharing/contracts/ui-screens.md` の「全画面に共通する表示」の最後に、上部のナビゲーションとフッターは 007 の `contracts/ui-header-footer.md` の §1・§2 に従うことを 1 行で足し、閲覧画面の「ゲームの切り替え」の行に、書き方は同じ契約の §3 に従うことを書き添える（plan.md の Structure Decision）
- [X] T019 `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` を実行し、すべて通ることを確かめる（SC-605）
- [ ] T020 `specs/007-compact-header/quickstart.md` の「手での確認」の 1〜11 を、幅 360px・iPhone SE・iPad の縦と横、ライトとダークで行う（手作業。SC-601 の変更の前との比べ方を含む）
- [X] T021 `CLAUDE.md` の「現在の状態」に、`specs/007-compact-header/` を実装したことと、残りの手作業のタスク（T020）を足す

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3（US2）→ Phase 4（US1）→ Phase 5（US3）・Phase 6（US4）→ Phase 7
- US2 を US1 より先に行う（上部から外す前に、フッターに行き先を用意する。外したあとも `create-event.spec.js` の「参加用 QR」のリンクが見つかるように）
- US3 は US2 のフッターが要る。US4 は US1 の T011 が要る。US3 と US4 は互いに依存しない
- 同じファイル（`src/ui/components/page.js`、`tests/e2e/compact-header.spec.js`）を変えるタスクは並べない

## Parallel Example

```text
# Phase 3（US2）: T005 のあと、CSS は別のファイルなので並べられる
T006 src/main.js の onRoute
T007 src/styles/layout.css の .pagefoot・.footlink

# Phase 4（US1）: T011 と、CSS の T012 は別のファイル
T011 src/ui/components/page.js の gameTabs
T012 src/styles/layout.css の .seg-label・.seg-num

# Phase 7: T017 と T018 は別のファイル
```

## Implementation Strategy

1. Phase 1・2 で、テストの準備とフッターを置く場所を作る
2. US2 でフッターを出す（この時点では上部の 4 つのボタンも残り、どちらからでも移れる）
3. US1 で上部を 2 つにし、ゲームの切り替えを番号にする → Issue の目的を満たす最小の形（MVP は US2 ＋ US1）
4. US3・US4 で、入力パッドとの関係と読み上げを、テストで固める
5. Phase 7 で、a11y のテストの対象の追加、001 の契約への参照、全テスト、手での確認

---

## Phase 8: PR #15 のレビューへの対応

- [X] T023 [US2] 複数行・複数件の通知でもフッターのリンクが隠れないよう、`src/main.js` で `#toasts` の高さを `ResizeObserver` で `--toasts-h` に書き、`src/styles/layout.css` の `.pagefoot` の下の余白を `max(96px, var(--toasts-h) + 16px)` にする。`tests/e2e/compact-header.spec.js` にテストを先に足し、`playwright.config.js` の `layoutSpecs` に `compact-header` を足して幅 360px・768px でも動かす（FR-604b、research.md の R609）
