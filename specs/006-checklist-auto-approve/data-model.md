# Data Model: spec-loop のカスタムのチェックリストの承認

アプリのデータ（Firestore・localStorage）は変えない。この機能で扱うのは、開発の手順が書くファイルの中身だけ。

## カスタムのチェックリスト（`FEATURE_DIR/checklists/<name>.md`、`requirements.md` 以外）

`speckit-checklist` が作る形（`.specify/templates/checklist-template.md`）に、spec-loop が 1 行足す。

| 部分 | 中身 | だれが書くか |
|---|---|---|
| 冒頭の説明 | `**Purpose**`・`**Review Ownership**`・`**Marker Semantics**` などの行 | `speckit-checklist`（変えない） |
| 承認の行 | `**承認**: spec-loop の委任のもと、エージェントが spec.md・plan.md と照らして判定し、満たす項目を [x] にした（判定と根拠は loop-log.md の「<日付> checklist」）。` | spec-loop（冒頭の説明のすぐあと。1 ファイルに 1 行、R502） |
| 項目 | `- [ ] CHK### <文>` または `- [x] CHK### <文>` | 文は `speckit-checklist`。印は spec-loop（判定）か利用者 |

項目の印の移り変わり:

- `[ ]` → `[x]`: spec-loop の判定で「満たす」「直して満たした」、または利用者に聞いて認められた。
- `[x]` → `[ ]`: spec-loop が判定し直して満たさなくなった（analyze の記録に書く、R506）、または利用者が外した（記録に無い。R504）。
- 利用者が外した項目は、利用者に聞かずに `[x]` に戻さない（FR-509）。
- 「利用者に聞いた」項目は、利用者の答え（直し方、当てはまらないとの承認、`[ ]` のまま残す）を記録に添える。`[ ]` のまま
  残すと決まったら、spec-loop は打ち切りとして終える（spec.md の Edge Cases）。

## 判定の記録（`FEATURE_DIR/loop-log.md`）

checklist の段のブロック（`## <日付> checklist`）に、次を書く:

- 作ったチェックリストのファイル名と項目の数、テーマ
- 直した所（ファイルと節、何を足したか）
- 判定の一覧（項目ごとに 1 行）: `CHK### — <満たす | 直して満たした | 利用者に聞いた> — <根拠（節、FR・SC・R の番号）>`
- 承認した件数／全件数、利用者が決めたこと（あれば）

analyze の段のブロック（`## <日付> analyze N 周目`）には、判定し直した項目があれば、同じ形の行と、印を変えたかを書く。

## 終わりの報告

R507 の形（要約、直して満たした項目、利用者に聞いた項目、記録の場所）。
