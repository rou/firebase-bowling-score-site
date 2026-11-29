---

description: "Task list for 004-coderabbit-review"
---

# Tasks: PR を作ったら、日本語のレビューが自動で付くようにする

**Input**: Design documents from `/specs/004-coderabbit-review/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/coderabbit-config.md、quickstart.md

**Tests**: 自動のテストは足さない（plan.md の Testing。設定は外部のサービスが読むので、手元で振る舞いを確かめられない）。
確かめは quickstart.md の V0〜V5 で行う。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- 2 つのストーリーは同じファイル（`.coderabbit.yaml`）を触るので、ストーリーどうしは並行にできない

---

## Phase 1: Setup

- [x] T001 リポジトリ直下に `.coderabbit.yaml` が無いことを確かめてから、新しく作る。1 行目に data-model.md の「`.coderabbit.yaml`」の制約にあるスキーマの指定のコメントだけを書く（`version` と `inheritance` は書かない、R301・R309）。ファイルの冒頭に、Issue #2・#3 と specs/004-coderabbit-review への参照を日本語のコメントで書く

---

## Phase 2: Foundational (Blocking Prerequisites)

なし（T001 で作ったファイルに、各ストーリーが項目を足す）。

---

## Phase 3: User Story 1 - PR を作るだけでレビューが付く (Priority: P1) 🎯 MVP

**Goal**: どのブランチに向けた PR にも、下書きでも、頼まずにレビューが付き、push のたびに足した分もレビューされる（FR-303〜FR-306）

**Independent Test**: PR を作って、頼まずにレビューが付くか（quickstart.md の V1）。push で足した分がレビューされるか（V3）。手で頼めるか（V4）

### Implementation for User Story 1

- [x] T002 [US1] `.coderabbit.yaml` に `reviews.auto_review` を足す。値は data-model.md の `.coderabbit.yaml` の `reviews.auto_review.enabled`、`reviews.auto_review.drafts`、`reviews.auto_review.base_branches`、`reviews.auto_review.auto_incremental_review`、`reviews.auto_review.auto_pause_after_reviewed_commits` のとおり。形は contracts/coderabbit-config.md の「ファイルの形」に合わせ、各項目に対応する FR と R を短い日本語のコメントで書く
- [x] T003 [US1] quickstart.md の V0 の前半を行う: `ruby -ryaml -e 'p YAML.load_file(".coderabbit.yaml")'` で読めて、T002 の値が出ること。秘密の値の grep で何も出ないこと（契約の C7、FR-307）
- [ ] T004 [US1] ブランチを push し、`main` に向けて PR を作る（**外に向けた操作なので、利用者に確かめてから行う**）。PR の本文に `Closes #2`・`Closes #3` を書く。だれもレビューを頼まない
- [ ] T005 [US1] quickstart.md の V1（頼まずにレビューが付く、契約の C1、SC-001）、V3（push で足した分がレビューされる、C2）、V4（`@coderabbitai review` で手で頼める、C6）を、T004 の PR で確かめ、結果を PR のコメントか作業の報告に残す。付かなければ quickstart.md の「うまくいかないとき」に従い、利用者に CodeRabbit の管理画面の確認を頼む（R309）
- [ ] T006 [US1] quickstart.md の V5（下書きの PR、`main` 以外に向けた PR、契約の C3・C4）を確かめる。確かめる機会が無ければ、未確認として報告する（試しの PR を作るのは外に向けた操作なので、利用者に確かめてから）

**Checkpoint**: 頼まなくてもレビューが付く（言語は問わない）

---

## Phase 4: User Story 2 - レビューが日本語で出る (Priority: P2)

**Goal**: レビューの要約と指摘の本文が日本語（FR-302）

**Independent Test**: 新しい PR の要約と指摘が日本語か（quickstart.md の V2）

### Implementation for User Story 2

- [x] T007 [US2] `.coderabbit.yaml` の最上位に data-model.md の `.coderabbit.yaml` の `language` を足す（`reviews` の下ではない、R302）。T004 で PR を作る前に入れておく（この PR が新しい設定でレビューされるため、R307）
- [ ] T008 [US2] quickstart.md の V2 を T004 の PR で確かめる（契約の C5、SC-002）。英語のまま残る部分があれば、どこかを記録する（R302 の Note）

**Checkpoint**: 頼まなくても、日本語のレビューが付く

---

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T009 [P] CLAUDE.md の「現在の状態」に、`specs/004-coderabbit-review/`（CodeRabbit の日本語の自動のレビュー）を実装済みとして足し、残りの手での確かめ（T006 など）を書く
- [x] T010 quickstart.md の V0 の後半を行う: `npm run test:unit`・`npm run test:rules`・`npm run test:e2e`・`npm run build` が通り、`dist` に `.coderabbit.yaml` が入らないこと（契約の C8、FR-308、SC-003）。`test:e2e` で、憲章の品質ゲートの 360px・768px とライト・ダークの表示も確かめる（plan.md の Constitution Check）
- [x] T011 作業ツリーにある、この機能と関係のない変更（`firebase.json`、`.agents/`、`.claude/skills/*`、`skills-lock.json`）をコミットに含めないことを確かめる（spec の Assumptions）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（T001）**: 最初
- **US1 のファイルの変更（T002・T003）** と **US2 のファイルの変更（T007）**: T001 のあと。同じファイルなので順に行う
- **PR（T004）**: T002・T003・T007・T010 のあと（PR の最初のレビューで、言語も自動のレビューも確かめるため）
- **PR での確かめ（T005・T006・T008）**: T004 のあと
- **T009**: いつでもよい（T004 の前にコミットに入れる）。T011 はコミットの前

### Within Each User Story

- 設定を書く → 手元で読めるか確かめる → PR で振る舞いを確かめる

### Parallel Opportunities

- T009（CLAUDE.md）は、`.coderabbit.yaml` の作業と並行にできる
- T005 と T008 は同じ PR を見るので、まとめて行える

---

## Parallel Example: User Story 1

```text
# .coderabbit.yaml の作業（T002 → T003）と並行に:
Task: "T009 CLAUDE.md の「現在の状態」に 004 を足す"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 → T002 → T003
2. ここで止めても、頼まなくてもレビューが付く（英語のまま）

### Incremental Delivery

1. T007 で言語を足す（ファイル 1 行なので、ふつうは MVP と一緒に入れる）
2. T009〜T011 → T004 で PR を作る
3. T005・T008 → T006 の順に確かめる
