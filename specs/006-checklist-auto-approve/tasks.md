---

description: "Task list for 006-checklist-auto-approve"
---

# Tasks: spec-loop のカスタムのチェックリストを、エージェントの判定で承認できるようにする

**Input**: Design documents from `/specs/006-checklist-auto-approve/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/spec-loop-checklist-approval.md、quickstart.md

**Tests**: 自動のテストは足さない（plan.md の Testing。手順書はエージェントが読んで従うもので、手元で実行して確かめられない）。
確かめは quickstart.md の V0〜V3 で行う。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- ストーリーの実装はどれも同じファイル（`.claude/skills/spec-loop/SKILL.md`）を触るので、ストーリーどうしは並行にできない

---

## Phase 1: Setup

- [x] T001 `.claude/skills/spec-loop/SKILL.md` の共通の決まり・5 の 2・7 の 2・8 の 3 を読み、書き換える文（「自分の判断だけで `[x]` にしない」「利用者が承認した項目だけを `[x]` にし」「multiSelect で、承認する項目を選んでもらう」など）を quickstart.md の V0 の grep で洗い出す。`.claude/skills/speckit-checklist/SKILL.md` の Ownership の決まりと、`.claude/skills/impl-loop/SKILL.md` の 1 の 3、`.claude/skills/speckit-implement/SKILL.md` の 2 を読み直す（R501・R505。これらのファイルは変えない）

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 `.claude/skills/spec-loop/SKILL.md` の 5 の 2 の冒頭に、`speckit-checklist` の決まりとの関係（委任）を書く: 利用者が `/spec-loop` を起動したことを、レビューする人からの明示的な依頼とみなし、判定と、満たす項目を `[x]` にすることの両方を任されたとする。範囲は spec-loop の中だけ、利用者の判断が要るもの（憲章・範囲・依存・有料の機能）と直しても満たせない項目を除く、利用者が外した `[x]` は戻さない（research.md の R501・R504、contracts の C8、FR-508・FR-509）
- [x] T003 `.claude/skills/spec-loop/SKILL.md` の共通の決まりの「質問は毎回利用者に聞く」に、「チェックリストの承認は質問に当たらない（5 の 2 でエージェントが判定する）。`speckit-checklist` のテーマなどの質問は聞く」を 1 文足す（R508）

**Checkpoint**: 委任の根拠と範囲が手順に書かれている

---

## Phase 3: User Story 1 - 承認の待ちで止まらずに spec-loop が終わる (Priority: P1) 🎯 MVP

**Goal**: checklist と analyze の段で、承認の問いを出さずに `[x]` にする（FR-501〜FR-503、FR-507、FR-510）

**Independent Test**: 書き換えた 5 の 2・7 の 2 に契約の C1〜C3・C7・C9 が書かれていること（quickstart.md の V0）。次の spec-loop で承認の問いが出ず、未チェックが 0 件（V1・V2）

### Implementation for User Story 1

- [x] T004 [US1] `.claude/skills/spec-loop/SKILL.md` の 5 の 2 の手順を書き換える: (1) 各項目を spec.md・plan.md（関わるなら data-model.md・contracts/・research.md）と照らして判定する（R503）、(2) 満たさない項目は直して食い違いを残さず、直したあとの内容で判定し直す、(3) 満たす項目を利用者に聞かずに `[x]` にする、(4) 利用者の判断が要る項目と直しても満たせない項目は通知してから聞き、答えの扱い（直す／当てはまらないとして `[x]`／`[ ]` のまま残して打ち切り）は spec.md の Edge Cases のとおりにする。承認のための AskUserQuestion の手順（4 つずつの問い、multiSelect）と「自分の判断だけで `[x]` にしない」を消す（contracts の C1〜C3、data-model.md の「カスタムのチェックリスト」の印の移り変わり）
- [x] T005 [US1] `.claude/skills/spec-loop/SKILL.md` の 7 の 2 を書き換える: 未チェックの項目は 5 の 2 と同じく判定して `[x]` にする。analyze で spec.md・plan.md を直した周は、R506 の基準で影響する項目を判定し直し、満たさなくなったら `[ ]` にして直してから `[x]` に戻し、その周の記録に書く。tasks.md だけを直した周は判定し直さない。完了の条件「`checklists/` のすべてのファイルで未チェック 0 件」は残す（contracts の C7・C9）
- [x] T006 [US1] `.claude/skills/spec-loop/SKILL.md` の 1 の 2（再開）と 5 の 2 に、再開のときは、記録に判定がある項目は spec.md・plan.md がその後変わっていなければ判定をやり直さなくてよいこと、利用者が外した `[x]`（記録では `[x]`、ファイルでは `[ ]`）は聞くことを書く（spec.md の Edge Cases「再開」、R504）

**Checkpoint**: 手順だけを読んで、承認の問い無しに checklist と analyze の段を終えられる

---

## Phase 4: User Story 2 - エージェントの判定をあとから確かめられる (Priority: P2)

**Goal**: 判定と根拠が記録・報告・ファイルに残る（FR-504〜FR-506）

**Independent Test**: 書き換えた手順に契約の C4〜C6 が書かれていること（V0）。次の spec-loop で記録・報告・承認の行がそろうこと（V1）

### Implementation for User Story 2

- [x] T007 [US2] `.claude/skills/spec-loop/SKILL.md` の 5 の 2 に、`loop-log.md` の checklist の記録の形を書く: data-model.md の「判定の記録」のとおり、項目ごとに 1 行（`CHK### — 判定 — 根拠`）、直した所、件数、利用者が決めたこと（contracts の C4、SC-503）
- [x] T008 [US2] `.claude/skills/spec-loop/SKILL.md` の 5 の 2 に、チェックリストのファイルの冒頭の説明のすぐあとに、data-model.md の「カスタムのチェックリスト」の承認の行を 1 行足すことを書く。項目の文と元の説明は変えない（contracts の C6、R502）
- [x] T009 [US2] `.claude/skills/spec-loop/SKILL.md` の 8 の 3 の報告に、R507 の形（チェックリストの承認した件数／全件数、直して満たした項目の番号・根拠・直した所、利用者に聞いた項目、全項目の記録の場所）を足す（contracts の C5、FR-505）

**Checkpoint**: 記録・報告・ファイルの 3 か所で、判定の出どころが分かる

---

## Phase 5: User Story 3 - 実装の段で未チェックの項目のために止まらない (Priority: P3)

**Goal**: `/impl-loop` と `speckit-implement` のチェックリストの確かめで止まらない（FR-510、SC-504）

**Independent Test**: `/impl-loop` と speckit の各スキルが変わっていないこと（V0 の `git diff`）。次の spec-loop の機能で `/impl-loop` が止まらないこと（V3）

### Implementation for User Story 3

- [x] T010 [US3] `.claude/skills/impl-loop/SKILL.md` の 1 の 3 と `.claude/skills/speckit-implement/SKILL.md` の 2 の条件が、spec-loop の完了の条件（T005 で残した未チェック 0 件）で両方とも通ることを読み直して確かめ、結果を `specs/006-checklist-auto-approve/loop-log.md` に書く（R505。どちらのファイルも変えない）

**Checkpoint**: Issue の「やること」の 3 を確かめた

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T011 [P] `CLAUDE.md` の進め方の `/spec-loop` の説明に「カスタムのチェックリストは、エージェントが照合して `[x]` にする（判定は loop-log.md）」を足し、現在の状態に `specs/006-checklist-auto-approve/`（Issue #9）を足す（R508）
- [x] T012 quickstart.md の V0 を行う: grep で古い決まりが残らず新しい決まりがあること、`git diff --name-only main -- .claude/skills/speckit-* .claude/skills/impl-loop` が空なこと、`npm run test:unit`・`npm run test:rules`・`npm run test:e2e` が通ること。あわせて契約の C1〜C9 を 1 つずつ手順の文と照らす
- [ ] T013 quickstart.md の V1〜V3（次の Issue の spec-loop と impl-loop で、承認の問いが出ない・記録がそろう・未チェック 0 件・impl-loop で止まらない）を確かめる。この機能の PR の中では機会が無いので、手での確認の残りとして報告する

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2 → US3 → Polish
- US1〜US3 と T002・T003 は同じファイルを触るので順に行う。T011（CLAUDE.md）だけは T002 のあといつでも並行にできる
- T012 は T002〜T011 のあと。T013 はマージのあと

## Parallel Example

```text
T004〜T009（spec-loop/SKILL.md）を順に進める間に、T011（CLAUDE.md）を並行して行える
```

## Implementation Strategy

- MVP は US1（T001〜T006）。ここまでで承認の問いが無くなる
- US2 で記録の形をそろえ、US3 で impl-loop との関係を確かめる
- 最後に V0 で、契約の全条件と古い決まりの消し忘れを見る

## Phase 7: Convergence

- [x] T014 `.claude/skills/spec-loop/SKILL.md` の 5 の 2 の 5 で利用者が外した `[x]` を見分ける時期を、再開のときに加えて 7 の analyze の各周の初めにも広げる per FR-509 (partial)
- [x] T015 `.claude/skills/spec-loop/SKILL.md` の 7 の 2 に、5 の 2 の 4 で `[ ]` のまま残すと決まった項目があれば、件数の基準を満たした時点で打ち切りとして抜けることを足す per FR-503・FR-510 (partial)
