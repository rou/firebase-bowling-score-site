---

description: "Task list for 008-project-status-sync"
---

# Tasks: loop 系のスキルで、Issue の Status を節目ごとに更新する

**Input**: Design documents from `/specs/008-project-status-sync/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/issue-status-script.md、contracts/loop-skills.md、quickstart.md

**Tests**: 判定の純粋関数のテストを書く（plan.md の Testing。憲章の III に合わせ、テストを先に書いて失敗を確かめてから作る）。
手順書の振る舞いは、quickstart.md の V0〜V3 で確かめる。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- 3 つのストーリーは同じスクリプトを使う。スクリプトは Phase 2 で作り、ストーリーの段では手順書を書き換える

---

## Phase 1: Setup

- [x] T001 `.claude/skills/spec-loop/SKILL.md`（共通の決まり、1 の 4、8 の 3）と `.claude/skills/impl-loop/SKILL.md`（承認の範囲、4 の 2、7 の 3）を読み、書き足す場所を決める。`vitest.config.js` の unit の `include`（`tests/unit/**/*.test.js`）で、`.claude/` の下のファイルを import するテストが動くことを確かめる（R706）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 2 つのスキルが共有する判定と読み書きのスクリプト（FR-711）。すべてのストーリーがこれを使う

- [x] T002 `tests/unit/issue-status.test.js` を書く: contracts/issue-status-script.md の判定の表 D1〜D15 を 1 行ずつテストにする（`decideStatusChange` と `normalizeName` を `.claude/skills/spec-loop/issue-status.mjs` から import。入力は data-model.md の 1 の `statuses`・`issue.open`・`issue.status`・`issue.canSet`、目標は data-model.md の 2、結果は data-model.md の 3 の `result`・`reason`）。import してもテストから gh を呼ばないことも確かめる。`npm run test:unit` で失敗することを確かめる
- [x] T003 `.claude/skills/spec-loop/issue-status.mjs` に純粋関数 `normalizeName` と `decideStatusChange(snapshot, target)` を作る（data-model.md の 3 の表を上から当てはめる。前後の判定は、開いた選択肢の表示の順で比べる。R703・R704）。T002 のテストを通す
- [x] T004 `.claude/skills/spec-loop/issue-status.mjs` に、直接動かしたときだけ動く CLI の部分を作る: 引数の確かめ（誤りなら終了コード 2）、`gh repo view` で owner・name、`gh api graphql` で data-model.md の 1 の形に読む（R702）、`decideStatusChange` で判定、`change` なら `setIssueStatus` を 1 回だけ呼ぶ、data-model.md の 4 の 1 行の JSON（`issue`・`result`・`reason`・`message`・`from`・`to`・`hint`）を出す。Issue が無ければ `failed`/`not-found`、権限のエラーなら `failed`/`no-permission` と `hint`（R705 の手順）、そのほかは `failed`/`error`。`message` は日本語。ID は出力にも書かない（FR-705）。gh は `node:child_process` の `execFileSync` で呼び、新しい依存は入れない
- [x] T005 quickstart.md の V1 の 4 つのコマンドを動かし、それぞれ期待どおりの JSON と終了コードになることを確かめる（Status は変わらない）

**Checkpoint**: スクリプトが単体で動き、判定のテストが通る

---

## Phase 3: User Story 1 - spec-loop を始めると、Issue が In progress になる (Priority: P1) 🎯 MVP

**Goal**: spec-loop がブランチを切ったあとに、渡した Issue を In progress にする

**Independent Test**: quickstart.md の V2

- [x] T006 [US1] `.claude/skills/spec-loop/SKILL.md` の 1 の 4 の、`loop-log.md` を作ったあと（specify の前）に、渡した各 Issue について `node .claude/skills/spec-loop/issue-status.mjs <N> "In progress"` を動かす手順を足す。1 つが失敗してもほかも動かす、結果は data-model.md の 5 の形で準備のブロックに書く（契約 C1・C5、FR-701・FR-707）
- [x] T007 [US1] `.claude/skills/spec-loop/SKILL.md` の 1 の 2（再開）に「Status は変えない」を足す（契約 C2、FR-701）
- [x] T008 [US1] `.claude/skills/spec-loop/SKILL.md` の共通の決まりに「Status の更新」の項を足す: 起動を、渡した Issue の Status を In progress にすることの承認とみなす（FR-714・契約 C8）。結果が何でもループを続け、質問も通知も足さない（C4・FR-706・FR-710）。打ち切り・失敗でも戻さない（C6・FR-713）。Done は付けない・Projects は扱わない・ID を書かない（C7）
- [x] T009 [US1] `.claude/skills/spec-loop/SKILL.md` の 8 の 3（報告）に、Status の更新の結果（変えた・飛ばした理由・`hint`）と、打ち切り・失敗のときのそのときの Status を載せることを足す（契約 C5・C6、FR-707・FR-713）

**Checkpoint**: spec-loop の手順に、In progress にする所・記録・報告・承認の範囲がそろう

---

## Phase 4: User Story 2 - impl-loop で DRAFT の PR を作ると、Issue が In review になる (Priority: P1)

**Goal**: impl-loop が DRAFT の PR を新しく作った直後に、`Closes #N` の Issue を In review にする

**Independent Test**: quickstart.md の V3

- [x] T010 [US2] `.claude/skills/impl-loop/SKILL.md` の 4 の 2 に、PR を新しく作ったときだけ `node .claude/skills/spec-loop/issue-status.mjs <N> "In review"` を動かす手順を足す（N は PR の本文の `Closes #N` と同じ番号。拾えなければ動かさず記録する。PR がすでにあれば動かさない）。結果は data-model.md の 5 の形で、更新の直後に PR に 1 つコメントし、終わりの PR のコメントと報告にも載せる（`loop-log.md` には書かない。PR #16 のレビューで改めた）。GitHub が先に In review にしていれば「すでにその値」になることを書く（契約 C3・C5、FR-702・FR-703、R707・R708）
- [x] T011 [US2] `.claude/skills/impl-loop/SKILL.md` の「承認の範囲」に「対象の Issue の Status を In review にすること」を足し、共通の決まりに、結果が何でもループを続ける・質問も通知も足さない・戻さない・Done を付けない・ID を書かない、を spec-loop と同じ言葉で足す（契約 C4・C6・C7・C8、FR-714）
- [x] T012 [US2] `.claude/skills/impl-loop/SKILL.md` の 7 の 3（報告）と 7 の 1 の PR のコメントに、Status の更新の結果を載せることを足す（`loop-log.md` の終わりのブロックには書かない。契約 C5、R708）

**Checkpoint**: impl-loop の手順に、In review にする所・記録・報告・承認の範囲がそろう

---

## Phase 5: User Story 3 - Status を変えられなくても、ループは止まらない (Priority: P1)

**Goal**: 飛ばす場合のすべてで、ループが続き、理由が記録と報告に出る

**Independent Test**: quickstart.md の V0（D1〜D15）と V1

- [x] T013 [US3] `.claude/skills/spec-loop/SKILL.md` の共通の決まりの「Status の更新」の項に、結果の `reason` ごとの記録の書き方（data-model.md の 4 の `reason` と 5 の形）と、`no-permission` のとき `hint`（R705 の手順）を記録と報告に添えることを足す。impl-loop の共通の決まりからこの項を参照する（FR-706・FR-708・FR-711）
- [x] T014 [US3] `tests/unit/issue-status.test.js` に、D15（複数の理由が同時のとき、表の上から当てはめる）と、`message` が日本語の空でない文であることのテストがあるかを見直し、無ければ足す（契約 issue-status-script の判定の表）

**Checkpoint**: 飛ばす場合のすべてが、テストと手順書の両方で扱われる

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T015 [P] `CLAUDE.md` の「現在の状態」に 008 を足し（残りは 008 の tasks.md の T019・T020）、「進め方」の `/spec-loop`・`/impl-loop` の説明に Status の更新を 1 行ずつ足す
- [x] T016 quickstart.md の V0 の grep を動かし、ID（`IS_kg` など）と `gh project` が手順書とスクリプトに無いことを確かめる。手順書を読み、contracts/loop-skills.md の C1〜C8 がすべて書かれていることを確かめる（SC-704）
- [x] T017 `npm run test:unit`・`npm run test:rules`・`npm run test:e2e` を通す（FR-712。アプリは変えないが、品質ゲートとして動かす）
- [x] T018 `git diff --name-only main` で、変えたファイルが plan.md の Source Code の 5 つと `specs/008-project-status-sync/` だけであることを確かめる（FR-712）
- [ ] T019 次の `/spec-loop` で quickstart.md の V2 を確かめる（手で。Status が Todo の Issue で、In progress になり、記録と報告に出る。Status のための質問・通知が出ない。SC-701・SC-705）
- [ ] T020 次の `/impl-loop` で quickstart.md の V3 を確かめる（手で。In review になる、またはすでにその値と記録される。SC-702・SC-705）

---

## Dependencies & Execution Order

- Phase 1 → Phase 2（T002 → T003 → T004 → T005）→ Phase 3〜5 → Phase 6
- US1（T006〜T009）と US2（T010〜T012）は別のファイルなので、Phase 2 のあとなら並行にできる。US3 の T013 は T008 のあと（同じ項に足す）、T014 は T003 のあと
- T019・T020 は、この機能をマージしたあとの次のループで行う（人の手が要る）

## Parallel Example

```text
# Phase 2 のあと:
T006〜T009（spec-loop/SKILL.md）  と  T010〜T012（impl-loop/SKILL.md）
T015（CLAUDE.md）は、いつでも
```

## Implementation Strategy

- MVP: Phase 1・2 と US1（spec-loop で In progress）。US3 の飛ばす扱いはスクリプトの判定に入っているので、MVP の時点でもループは止まらない
- 次に US2（impl-loop で In review）、US3 の手順書とテストの仕上げ、Polish
