# Feature Specification: loop 系のスキルで、Issue の Status を節目ごとに更新する

**Feature Branch**: `008-project-status-sync`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "GitHub Issue #8「loop 系のスキルで Issue の Status（GitHub Projects）を自動で更新する」に対応してください。"
（背景: `/spec-loop` と `/impl-loop` は Issue を起点に仕様から PR まで進めるが、Issue の Status は手で変えている。
ループがどこまで進んだかが画面から分からず、変え忘れも起きる。やること: Status の選択肢を確かめる。権限（`project` スコープ）が
無いときは更新だけ飛ばしてループは続け、`loop-log.md` と最後の報告に残す。`/spec-loop` の開始（ブランチを切ったとき）→
In Progress、`/impl-loop` の DRAFT の PR を作ったとき → In Review（選択肢に無ければ In Progress のまま）。Done は組み込みの
仕組み（Issue が閉じたら Done）に任せられるか確かめる。ID は直書きせず、実行時に名前から引く。触るのは
`.claude/skills/spec-loop/SKILL.md` と `.claude/skills/impl-loop/SKILL.md`。アプリのコードは触らない）

## 背景

このリポジトリでは、Issue を起点に `/spec-loop`（仕様〜タスク）と `/impl-loop`（実装〜DRAFT の PR とレビュー対応）を回す。
Issue の Status（Todo / In progress / In review / Done など）は、今は手で変えている。ループがどこまで進んだかが
Issue の一覧から分からず、変え忘れも起きる。

Issue #8 は GitHub Projects の Status を想定して書かれたが、調べた時点（2026-11-29）では、リポジトリの持ち主にも
リポジトリにも Project は 1 つも無い。一方、このリポジトリでは、Issue そのものに付く Status（GitHub の
「Issue statuses」。public preview）が使えて、すべての Issue に値が付いている。利用者は、この Issue そのものの
Status だけを変えると決めた（Clarifications）。

この機能では、2 つのスキルが節目ごとに、対象の Issue の Status を自動で変える。変えられないとき（Status が使えない、
権限が足りない、選択肢が無い、コマンドが失敗したなど）は、更新だけを飛ばし、ループそのものは止めない。
飛ばしたことと理由は、記録と最後の報告に残す。

調べた時点の、このリポジトリの Status の選択肢（表示順）: Backlog、Todo、In progress、In review（以上は開いた Issue）、
Done、Not planned、Duplicate（以上は閉じた Issue）。PR のマージで閉じた Issue（#13、#9 など）は、すでに Done になっている。

アプリの機能、データの形、セキュリティのルール、ビルド、自動テストは変えない。

## Clarifications

### Session 2026-11-29

- Q: Issue が複数の Project に載っているとき、Status をどう変えるか → A: GitHub Projects は使わず、Issue そのものの Status だけを変える
  （Project が 1 つも無く、Issue に Status が付いているため。Project の項目は扱わない）
- Q: ループが打ち切り・失敗で終わったとき、ループの中で変えた Status を戻すか → A: 戻さず、そのまま残す。報告に今の Status を書く

## User Scenarios & Testing *(mandatory)*

### User Story 1 - spec-loop を始めると、Issue が In progress になる (Priority: P1)

利用者が `/spec-loop <N>` を起動する。スキルが機能のブランチを切ったところで、Issue #N の Status を In progress にする。
利用者は Issue の一覧で、その Issue に取りかかったことが分かる。

**Why this priority**: Issue の完了の条件の 1 つ目。いちばんよく通る節目で、変え忘れがなくなる。

**Independent Test**: Status が Todo の Issue で `/spec-loop` を始め、ブランチを切った直後に、その Issue の Status が
In progress になっていることを確かめる。

**Acceptance Scenarios**:

1. **Given** Issue #N の Status が Todo, **When** `/spec-loop N` がブランチを切る,
   **Then** Status が In progress になり、`loop-log.md` の準備のブロックに前後の値が残る。
2. **Given** `/spec-loop` に複数の Issue 番号を渡した, **When** ブランチを切る,
   **Then** それぞれの Issue について同じく In progress にする（1 つが失敗しても、ほかは試す）。
3. **Given** 中断のあとに `/spec-loop` を再開した, **When** 準備の段を飛ばす,
   **Then** Status は変えない（ブランチを切った節目は、もう過ぎているため）。

---

### User Story 2 - impl-loop で DRAFT の PR を作ると、Issue が In review になる (Priority: P1)

利用者が `/impl-loop` を回し、DRAFT の PR ができたところで、対象の Issue の Status を In review にする。
In review の選択肢が無ければ、Status は変えず（In progress のまま）、そのことを記録する。

**Why this priority**: Issue の完了の条件の 2 つ目。

**Independent Test**: `/impl-loop` を回し、DRAFT の PR を作った直後に Status が In review になることを確かめる。

**Acceptance Scenarios**:

1. **Given** Status に In review の選択肢がある, **When** `/impl-loop` が DRAFT の PR を作る,
   **Then** Status が In review になり、その場で PR のコメントに結果が残り、終わりの PR のコメントと最後の報告にも出る
   （impl-loop は push のあとなので `loop-log.md` には書かない。FR-707）。
2. **Given** Status に In review の選択肢が無い, **When** DRAFT の PR を作る,
   **Then** Status を変えず、「In review が無いので変えなかった」と PR のコメントに記録し、報告する。
3. **Given** PR がすでにあり、`/impl-loop` がそれを使う（新しく作らない）, **When** その段を通る,
   **Then** Status は変えない（DRAFT の PR を作った節目ではないため）。報告には「PR がすでにあったので変えなかった」と書く。
   PR 番号を渡して再開したときは、PR のコメントに残った Status の結果を報告に使う。

---

### User Story 3 - Status を変えられなくても、ループは止まらない (Priority: P1)

リポジトリで Issue の Status が使えない、トークンに権限が無い、選択肢が見つからない、通信や権限で更新が失敗した、
などのとき、スキルは Status の更新だけを飛ばしてループを続ける。飛ばしたことと理由は、記録（spec-loop は `loop-log.md`、impl-loop は PR のコメント。FR-707）と最後の報告に出る。
権限が足りないときは、足す手順も報告に添える。

**Why this priority**: Issue の完了の条件の 3 つ目。Issue の Status は public preview で、使えないリポジトリもある。

**Independent Test**: Status の更新が失敗する状況（たとえば、存在しない選択肢の名前を探させる）で節目を通り、ループが止まらずに
進み、記録（FR-707）と最後の報告に理由が出ることを確かめる。

**Acceptance Scenarios**:

1. **Given** リポジトリで Issue の Status が使えない（選択肢の一覧が得られない）, **When** 節目に来る,
   **Then** 更新を飛ばし、ループを続ける。記録と報告に理由が出る。
2. **Given** トークンでは Status を変えられない（権限が無い）, **When** 節目に来る,
   **Then** 更新を飛ばし、ループを続ける。記録と報告に、理由と権限を足す手順が出る。
3. **Given** In progress の選択肢が無い, **When** spec-loop の節目に来る,
   **Then** 更新を飛ばし、見つからなかった名前を記録・報告する。
4. **Given** 更新のコマンドが失敗した（通信など）, **When** 節目に来る,
   **Then** やり直しを繰り返さず、エラーの要点を記録・報告して、ループを続ける。

---

### Edge Cases

- Issue の Status が、節目で付ける値より先に進んでいる（例: spec-loop を始めるときにすでに In review）: 後戻りさせない。
  変えずに、そのことを記録する。「先」は、選択肢の表示順で、開いた Issue の選択肢の中で後ろにあるものとする。
- Issue が閉じている（Done・Not planned・Duplicate など）: spec-loop は 1 の 1 で利用者に聞く（今の決まり）。続けると決まっても、
  Status は変えない（Status を開いた Issue の値にすると、Issue が開き直されるため）。
- Status が Backlog・Todo・未設定: 節目の値に変えてよい（前に進む変更）。
- ループが打ち切り・失敗で終わった: Status は戻さない（FR-713）。再開すれば、過ぎた節目は飛ばす。
- 選択肢の名前の大文字・小文字や前後の空白の違い（`In Progress` と `In progress` など）: 同じものとして扱う。
- DRAFT の PR を作った時点で、GitHub が自動で In review にしていた（PR を Issue に結び付けると In review にする、GitHub の
  自動の動き）: 「すでにその値」として飛ばし、記録する（エラーではない）。
- Done: スキルは Done にしない。PR のマージで Issue が閉じると、Status は GitHub が Done にする（#13・#9 で確かめた）。
- Issue の Status は public preview で、仕組みや名前が変わることがある: 変わって引けなくなったら、更新を飛ばして記録する
  （ループは止めない）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-701**: `/spec-loop` は、新しく始めるとき、機能のブランチを切ったあと（specify を呼ぶ前）に、渡された各 Issue の
  Status を In progress にする。再開のときは変えない。
- **FR-702**: `/impl-loop` は、DRAFT の PR を新しく作った直後に、対象の Issue の Status を In review にする。
  In review の選択肢が無ければ変えない。PR がすでにあって作らなかったときは変えない。
- **FR-703**: 対象の Issue は、spec-loop では引数の Issue 番号、impl-loop では PR の本文の `Closes #<番号>` に使う Issue 番号
  （今の impl-loop が spec.md の Input から拾うもの）とする。番号が拾えなければ、更新を飛ばして記録する。
- **FR-704**: 変えるのは Issue そのものの Status だけとする。GitHub Projects の項目は扱わない。
- **FR-705**: Status の選択肢と Issue は、実行時に名前と番号から引く。スキルのファイルに ID を書かない。
- **FR-706**: Status を変えられないとき（Status が使えない、権限が無い、選択肢が無い、コマンドが失敗した、後戻りになる、
  Issue が閉じている）は、更新だけを飛ばし、ループを止めない。利用者に質問もしない。やり直しは繰り返さない。
- **FR-707**: Status の更新の結果（変えた: 前後の値／飛ばした: 理由）を、記録（spec-loop はその段の `loop-log.md` のブロック。
  impl-loop は push のあとなので `loop-log.md` には書かず、更新の直後に PR に 1 つコメントし、終わりの PR のコメントにも載せる）と、ループの最後の
  報告に出す。
- **FR-708**: 権限が足りないときの報告には、権限を足す手順を添える。同じ手順をスキルにも書く。
- **FR-709**: Done はスキルでは付けない。Issue が閉じたときに GitHub が Done にすることに任せる。閉じた Issue の選択肢
  （Done・Not planned・Duplicate など）は、どの節目でも付けない（付けると Issue が閉じ、impl-loop の「Issue を閉じない」に反するため）。
- **FR-713**: ループが打ち切り・失敗で終わっても、ループの中で変えた Status は戻さない。最後の報告に、そのときの Status を書く。
- **FR-714**: 2 つのスキルの手順書は、それぞれの承認の範囲に、起動によって対象の Issue の Status を変えること（spec-loop は In progress、
  impl-loop は In review）を明記する。
- **FR-710**: Status の更新は、ループの通知の決まり（利用者の答えを待つ直前と終わり）を増やさない。終わりの通知に、
  飛ばしたことを短く添えるのはよい。
- **FR-711**: 2 つのスキルで、Status を引いて変える手順は同じものを使う（片方だけ直して食い違わないように）。
- **FR-712**: アプリのコード、データの形、セキュリティのルール、ビルド、自動テストは変えない。実行時の依存も足さない。

### Key Entities

- **Issue の Status**: Issue そのものに付く 1 つの値（GitHub の Issue statuses）。リポジトリごとに選択肢（名前・表示順・開いた/閉じた）が
  ある。GitHub Projects の項目の Status のフィールドとは別のもので、この機能が「Status」と書くときは、いつもこちらを指す
  （Project に同じ名前の値があれば GitHub が連動させるが、この機能は Project 側を読み書きしない）。
- **Status の更新の結果**: 節目ごとの 1 件。対象の Issue、前の値、後の値、または飛ばした理由。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-701**: Status が Todo の Issue で `/spec-loop` を始めると、ブランチを切った直後に Status が In progress になる
  （手での操作 0 回）。
- **SC-702**: `/impl-loop` が DRAFT の PR を作ると、Status が In review になる（手での操作 0 回）。
- **SC-703**: Status を変えられない場合（使えない、権限が無い、選択肢が無い、失敗した、後戻りになる）のどれでも、ループは最後まで
  進み、更新を飛ばしたことと理由が、記録（spec-loop は `loop-log.md`、impl-loop は PR のコメント。FR-707）と最後の報告の両方に出る。
- **SC-704**: スキルのファイルに、Issue や Status の選択肢の ID が 1 つも書かれていない。
- **SC-705**: Status の更新のために、利用者への質問も、ループの停止も、1 回も増えない。

## Assumptions

- `/spec-loop`・`/impl-loop` の起動を、その Issue の Status を節目で変えることの承認とみなす（Issue の依頼そのものが
  「自動で変える」ため）。変えるのは利用者のリポジトリの Issue の 1 つの値で、元に戻せる。
- Status の操作には `gh` を使う（すでに使っている道具）。新しい道具は持ち込まない。使い方は、計画の段で GitHub の公式の
  ドキュメントで確かめる。
- Issue #8 の「`project` スコープが要る」は Projects を前提にした記述で、Issue そのものの Status に要る権限は計画の段で確かめる。
  調べた時点のトークンでは、Issue #8 の Status を変えてよいと GitHub が答えている。
- ブランチ名と `FEATURE_DIR` の `008-project-status-sync` は、Projects を前提にした最初の名前のまま使う。
