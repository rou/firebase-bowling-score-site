---

description: "Task list for 009-admin-null-text"
---

# Tasks: 幹事画面に「null」という文字が出ないようにする

**Input**: Design documents from `/specs/009-admin-null-text/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/dom-children.md

**Tests**: 書く。spec の FR-805（画面のテスト）と FR-806（ユニットテスト）が求めている。憲章 III の進め方に合わせ、
テストを先に書き、失敗を確かめてから直す（research.md の R806）。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**データの制約**: 保存するデータは変えない（data-model.md）。制約のあるフィールドは無い。

**ストーリーの順**: US1（P1）は幹事画面、US2（P2）はほかの画面・状態の帯・フッター。どちらも Phase 2 の `setChildren()` を使う。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1・US2)

---

## Phase 1: Setup

**Purpose**: 変える前の状態を確かめる

- [X] T001 変える前に `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` を実行し、すべて通ることを確かめる（tests/unit/、tests/rules/、tests/e2e/）。通らなければ、ここで止めて報告する

---

## Phase 2: Foundational（すべてのストーリーの前提）

**Purpose**: 子の整え方と入れ替えの関数を、テストを先にして作る（FR-803・FR-806、contracts/dom-children.md、R802・R804）

- [X] T002 tests/unit/dom-children.test.js を新しく作る（`environment: 'node'` のまま。DOM の依存を足さない）。`src/ui/dom.js` から `childList`・`setChildren` を読み、contracts/dom-children.md の表のとおりに確かめる: `null`・`undefined`・`false` を飛ばす、`0` → `"0"`・`''` → `''`・`true` → `"true"`、入れ子の配列が順に平らになる、要素に見立てたオブジェクトはそのまま（同じ参照）、`'<b>x</b>'` は文字列のまま。`setChildren` は `replaceChildren` の呼び出しを記録する偽の要素を渡し、整えた並びで 1 回だけ呼ばれること、子が無いときは引数無しで呼ばれること。`npm run test:unit` で失敗する（関数が無い）ことを確かめる
- [X] T003 src/ui/dom.js に `childList(children)` と `setChildren(node, ...children)` を足して書き出す（contracts/dom-children.md）。`el()` の子は `childList(children)` の順に 1 つずつ `node.append(c)` で入れ、今の `append()` を消す。`document`・`Node` を `childList` で使わない（R802）。ファイルの先頭の説明と `el()` の JSDoc に、子の決まりが `setChildren` と同じであることを書く。T002 が通ることを確かめる

**Checkpoint**: `npm run test:unit` が通る。`el()` の呼び方は変わらない

---

## Phase 3: User Story 1 - 幹事画面に意味の無い文字が出ない (Priority: P1) 🎯 MVP

**Goal**: 編集期間内・期間後、家族 0 件・1 件以上のどれでも、幹事画面に「null」「undefined」が出ない（FR-801・FR-802）

**Independent Test**: 幹事画面の 4 通りと、メンバーを足したあとの描き直しで、`#app` の本文に `null`・`undefined` が無く、
出すべき案内と欄だけが出る

### Tests for User Story 1

- [X] T004 [US1] tests/e2e/no-null-text.spec.js を新しく作り、research.md の R805 の 1・2・4 を書く（`clearAll`・`seedEvent` を tests/e2e/fixtures.js から使う。名前は日本語で、`null`・`undefined` を含めない）。1: 編集期間内・家族 0 件／編集期間内・家族 2 件／編集期間後・家族 0 件／編集期間後・家族 2 件で `#/e/<id>/admin` を開き、「イベント」の見出しが出てから、`#app` の `innerText` が `/\bnull\b/`・`/\bundefined\b/` に合わないこと、「このイベントの編集期間は終わりました」の案内が期間後だけ、「家族」の見出しが家族 2 件のときだけ出ること（FR-802）。2: 編集期間内・家族 0 件で、幹事画面からメンバーを 1 人（家族を付けて）追加し、「家族」の見出しが出たあとも `null` が無いこと。4: 2 のあと、「メンバー」の見出しが 1 つだけであること。iphone-se で動かし、編集期間内の 2 通りと 2 が失敗することを確かめる（`npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test no-null-text --project=iphone-se"`）

### Implementation for User Story 1

- [X] T005 [US1] src/ui/views/admin.js の `replaceChildren(` の 3 か所（`head`・読み込み中の `body`・`render()` の `body`）を `setChildren(` にし、`setChildren` を `../dom.js` から読む（R803）。`render()` の並びと、`expired ? ... : null`・`familiesSection()` の `null` はそのままでよい（`setChildren` が飛ばす）。T004 が通ることを確かめる

**Checkpoint**: Issue #11 の 2 か所の `null` が消える（MVP）

---

## Phase 4: User Story 2 - ほかの画面でも同じことが起きにくい (Priority: P2)

**Goal**: 閲覧・入力・参加用 QR・状態の帯・フッターの中身の入れ替えが、すべて `setChildren` を通る（FR-804・SC-804）

**Independent Test**: `grep -rn "replaceChildren(" src` が `src/ui/dom.js` の中と `src/router.js` の引数の無い 1 か所だけになり、
各画面の本文・フッター・状態の帯に `null`・`undefined` が無い

### Tests for User Story 2

- [X] T006 [US2] tests/e2e/no-null-text.spec.js に research.md の R805 の 3・5 を足す。3: 家族 1 件以上・1 レーンのイベントで、閲覧（`#/e/<id>`）・入力のレーンを選ぶ画面（`#/e/<id>/input`）・レーン 1 の入力画面（`#/e/<id>/input/l1`）・参加用 QR（`#/e/<id>/share`）を開き、各画面の見出しや欄が出てから、`#app`・`#footer`・状態の帯（`#status`）の `innerText` に `null`・`undefined` が無いこと。5: そのイベントの 1 人の名前を `<b>山田</b> 健` にし、閲覧画面にその文字がそのまま出て、スコア表の中に `b` の要素が無いこと（FR-806）。レーンを選ぶ画面は、いまの実装では失敗する（`renderPicker` が見つからないレーンの案内の場所に `null` を渡すため。実装の段でわかった）。ほかの画面は、いまの実装でも通ってよい

### Implementation for User Story 2

- [X] T007 [P] [US2] src/ui/views/viewer.js の `replaceChildren(` の 3 か所を `setChildren(` にする（R803）
- [X] T008 [P] [US2] src/ui/views/input.js の `replaceChildren(` の 4 か所を `setChildren(` にする（R803）。描き直しても入力中の欄が残る扱い（`deferWhileEditing`）は変えない
- [X] T009 [P] [US2] src/ui/views/share.js の `replaceChildren(` の 2 か所を `setChildren(` にする。`status` は `setChildren(status, m && state.eventMissing ? m : null)` の形にしてよい（R803）
- [X] T010 [P] [US2] src/ui/components/status-bar.js の `replaceChildren(` の 2 か所を `setChildren(` にする（R803）。`replaceWith`・`prepend` は変えない
- [X] T011 [P] [US2] src/main.js のフッターの `footerHost.replaceChildren(...(pageFooter(route) ?? []))` を `setChildren(footerHost, pageFooter(route))` にする（R803）。見つからない画面の `root.append(...)` は変えない
- [X] T012 [US2] `grep -rn "replaceChildren(" src` を実行し、`src/ui/dom.js` の `setChildren` の中と、`src/router.js` の引数の無い `root.replaceChildren()` だけが残ることを確かめる（SC-804、contracts/dom-children.md の「使う所」）。T006 と、既存の画面のテストが通ることを確かめる

**Checkpoint**: 全画面・状態の帯・フッターの入れ替えが `setChildren` を通る

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T013 CLAUDE.md の「実装で気をつけること」の `el()` の行に、要素の中身を入れ替えるときは `replaceChildren` を直接呼ばず `src/ui/dom.js` の `setChildren()` を使う（`null` などを `el()` と同じく飛ばす。009）ことを足し、「現在の状態」に 009 を足す
- [X] T014 `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` をすべて実行し、通ることを確かめる（SC-803）
- [ ] T015 quickstart.md の「手での確認」の 1〜4 を、`npm run emulators` と `npm run dev` で幅 360px にして確かめる（利用者が行う。結果を記録する）

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3（US1）→ Phase 4（US2）→ Phase 5
- T002 → T003（テストを先に）。T004 → T005。T006 → T007〜T011 → T012
- US2 は US1 に依存しないが、T004 と T006 は同じファイル（tests/e2e/no-null-text.spec.js）なので、T004 のあとで T006 を書く
- T007〜T011 はそれぞれ別のファイルなので並べられる

## Parallel Example

```text
# Phase 4（US2）: T006 のあと、別のファイルなので並べられる
T007 src/ui/views/viewer.js
T008 src/ui/views/input.js
T009 src/ui/views/share.js
T010 src/ui/components/status-bar.js
T011 src/main.js
```

## Implementation Strategy

1. Phase 1 で、変える前のテストが通ることを確かめる
2. Phase 2 で、`childList`・`setChildren` をテストを先にして作る
3. US1 で幹事画面を置き換える → Issue #11 の 2 か所が消える（MVP）
4. US2 で残りの画面・状態の帯・フッターを置き換え、`grep` で漏れが無いことを確かめる
5. Phase 5 で、CLAUDE.md の決まり、全テスト、手での確認
