# Research: loop 系のスキルで、Issue の Status を節目ごとに更新する

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-11-29

調べたもの: GitHub の changelog「Issue statuses and repository boards are in public preview」（2026-11-23。
https://github.blog/changelog/2026-11-23-issue-statuses-and-repository-boards-are-in-public-preview ）、GraphQL の
リファレンス（https://docs.github.com/en/graphql/reference/issues ）、このリポジトリでの GraphQL の introspection と読み取りの
問い合わせ（2026-11-29、gh 2.96.0）。

## R701: GitHub Projects ではなく、Issue そのものの Status を使う

- **Decision**: Issue そのものに付く Status（Issue statuses。public preview）を変える。Projects の項目は扱わない。
- **Rationale**: 利用者の決定（spec の Clarifications）。持ち主にもリポジトリにも Project は 0 件で、Issue #8 もどの Project にも
  載っていない。一方、リポジトリの `planningStatuses` には 7 つの選択肢があり、すべての Issue に値が付いている。changelog には
  「Project に Issue の Status と同じ名前の値があれば、どちらかを変えるともう一方も変わる」とあり、あとで Project を使っても食い違わない。
- **Alternatives considered**: Projects の Status を変える（Issue #8 の元の案）。Project が無いので何もできず、`project` スコープも要る。

## R702: 読み書きは `gh api graphql` で行う

- **Decision**: 読む: `repository(owner, name) { planningStatuses(first: 50) { nodes { id name category { state } } }
  issue(number) { id state status { id name } viewerCanSetStatus } }`。書く: `setIssueStatus(input: { issueId, statusId })`。
- **Rationale**: gh 2.96.0 の `gh issue edit` に Status の指定は無い（`--help` で確かめた）。GraphQL には `Issue.status`
  （`PlanningStatus`: `id`・`name`・`category { key name state stateReason }`）、`Issue.viewerCanSetStatus`、
  `Repository.planningStatuses`（表示の順）、`setIssueStatus`（入力は `issueId`・`statusId`・閉じて重複にするときの `duplicateIssueId`）が
  ある（introspection で確かめた）。preview のヘッダーは要らない（付けずに読めた。changelog にも書かれていない）。
  `gh` はすでに使っている道具で、新しい依存にならない。
- **Alternatives considered**: REST（Status の操作が見つからない）、Projects の `gh project item-edit`（R701 で使わない）。

## R703: ID は毎回、名前から引く

- **Decision**: 毎回 `planningStatuses` を読み、名前で選択肢を探す。大文字・小文字と前後の空白は無視して比べる。
  スキルにもスクリプトにも ID を書かない（FR-705）。
- **Rationale**: ID（`IS_kgAE` など）はリポジトリごとに違い、preview の間は変わるおそれもある。1 回の問い合わせで Issue と一緒に
  読めるので、手間は増えない。Issue #8 の文は `In Progress`・`In Review`、GitHub の名前は `In progress`・`In review` で、
  大文字・小文字の違いを吸収する必要がある。

## R704: 前に進むときだけ変える。閉じた Issue の選択肢は付けない

- **Decision**: 開いた Issue の選択肢（`category.state` が `OPEN`）を、`planningStatuses` の表示の順に並べ、今の値が目標より
  前（または未設定）のときだけ変える。同じなら「すでにその値」、後ろなら「後戻りになる」で飛ばす。目標が閉じた Issue の選択肢
  （`CLOSED`）なら付けない。Issue が閉じていれば変えない。
- **Rationale**: spec の Edge Cases と FR-709。`setIssueStatus` は「Status に合わせて Issue を閉じたり開き直したりする」ので、
  閉じた Issue の選択肢を付けると Issue が閉じ、閉じた Issue に開いた選択肢を付けると開き直す。impl-loop は Issue を閉じない決まり
  なので、どちらもしない。このリポジトリの順は Backlog → Todo → In progress → In review（開いた）、Done・Not planned・Duplicate（閉じた）。

## R705: 権限は `viewerCanSetStatus` で確かめ、足す手順は `gh auth refresh -s repo`

- **Decision**: 書く前に `viewerCanSetStatus` を見て、`false` なら「権限が無い」で飛ばす。書き込みが権限のエラー
  （`INSUFFICIENT_SCOPES`・`FORBIDDEN` など）で失敗したときも同じ理由にする。報告に添える手順は
  「`gh auth refresh -h github.com -s repo`（fine-grained のトークンなら、そのリポジトリの Issues を Read and write に）」。
- **Rationale**: 公式の文書には、Status を変えるのに要る権限が書かれていない（2026-11-29 時点）。GitHub が答える
  `viewerCanSetStatus` が、今のトークンで変えられるかのいちばん確かな目安になる。今のトークン（スコープ `repo` などを持つ）では
  Issue #8 で `true` だった。Issue の書き込みは、classic のトークンでは `repo`（公開のリポジトリなら `public_repo`）の範囲。
  Issue #8 の「`project` スコープが要る」は Projects を前提にしたもので、この方式では要らない。
- **Alternatives considered**: `gh auth status` のスコープの文字列を見る（fine-grained のトークンや GitHub App では出ない。
  見るべきスコープも文書に無い）。

## R706: 判定と読み書きは、2 つのスキルで共有する 1 本のスクリプトにまとめる

- **Decision**: `.claude/skills/spec-loop/issue-status.mjs`（Node の ES Modules。依存は Node の標準だけ）を作る。
  判定は純粋関数 `decideStatusChange(snapshot, target)` に分け、`gh` を呼ぶ部分（読む・書く）と分ける。スキルは
  `node .claude/skills/spec-loop/issue-status.mjs <Issue 番号> "<目標の名前>"` を動かし、出力の 1 行の JSON を読んで記録する。
  impl-loop も同じファイルを呼ぶ。終了コードは、引数の誤りのときだけ 2、それ以外は 0（ループを止めないため。結果は JSON の `result`）。
- **Rationale**: FR-711（2 つのスキルで同じ手順）。判定の分かれ道（使えない・閉じている・権限・選択肢が無い・同じ・後戻り・変える）は
  7 つあり、手順書の文で書くと、エージェントが毎回解釈して食い違うおそれがある。純粋関数にすれば Vitest の unit で確かめられる
  （`tests/unit/issue-status.test.js`。`npm run test:unit` に入る）。Node と Vitest はすでにある。既存の impl-loop のスクリプトは
  bash と jq だが、判定をテストするには JS のほうが既存のテストの仕組みに乗る。
- **Alternatives considered**: bash と jq（判定のテストに、偽の `gh` を置く仕組みが要る）。手順書の文だけ（テストできない、食い違う）。
  `.claude/` の外（`scripts/`）に置く（`scripts/` は公開するアプリのビルドの道具で、開発のエージェントの道具と混ぜない）。

## R707: Done と In review の自動の動きは GitHub に任せ、スキルはそれと食い違わないようにする

- **Decision**: スキルは Done を付けない。impl-loop の In review は付けるが、GitHub がすでに In review にしていれば
  「すでにその値」で飛ばす（R704 のとおり、エラーではない）。
- **Rationale**: changelog の自動の動き:「開いた PR を Issue に結び付けると、Issue は In review になる」「Issue に人を割り当てると Todo になる」。
  Issue が閉じたときに Done になる動きは文書には無いが、このリポジトリでは PR のマージで閉じた #13・#9・#4 などがすべて Done で、
  閉じると Done になっている（`setIssueStatus` の「Status に合わせて閉じる・開く」の逆向きと考えられる）。impl-loop の PR の本文には
  `Closes #N` があるので、PR を作った時点で GitHub が In review にしている可能性が高い（下書きの PR でも同じかは未確認。どちらでも
  スキルの結果は「変えた」か「すでにその値」になり、Status は In review にそろう）。
- **Alternatives considered**: impl-loop の In review をやめて GitHub に任せる（下書きの PR で動かなかったとき、Issue の完了の条件を
  満たさない。preview の動きが変わることもある）。

## R708: 手順の置き場所と、記録・報告の形

- **Decision**: 権限を足す手順は、スクリプトの出力（`hint`）と spec-loop の手順書に書き、README には書かない。記録は、その段の
  `loop-log.md` のブロックに 1 行（impl-loop は、終わりの PR のコメントにも載せる）（`- Status: #N <前> → <後>` か `- Status: #N 飛ばした（<理由>）`）。最後の報告にも同じ内容を出す。
  打ち切り・失敗で終わるときの報告には、そのときの Status を書く（FR-713。戻さない）。
- **Rationale**: README は、アプリを自分の Firebase で動かす人向け（003）で、このスキルを使うのは開発者だけ。impl-loop の終わりの
  結果は `loop-log.md` に書かない決まり（ef2a616）なので、impl-loop の Status の記録は、PR を作る段（4）のブロックに書く
  （終わりの段ではない）。
- **追記（PR #16 のレビュー）**: impl-loop の Status の結果は、4 の 1 の push のあとに出るので、`loop-log.md` に書くとコミットされずに
  作業ツリーに残る（最初のレビューに指摘が無ければ、6 の 3 のコミットが起きない）。そのため impl-loop では `loop-log.md` に書かず、
  終わりの PR のコメント（7 の 1）と報告にだけ載せる。あわせて impl-loop の「記録」を、push のあとは 6 の 3 のコミットに含めるときだけ
  書く、に改めた。
- **追記（PR #16 の 2 回目のレビュー）**: レビューを待つ段で止まる（timeout など）と 7 の 1 の PR のコメントが作られず、再開でも Status の
  更新はやり直さないので、記録が報告にしか残らない。そのため、更新の直後（レビューを待つ前）に PR に結果を 1 つコメントする。

## R709: 通知と承認の範囲

- **Decision**: Status の更新のための通知と質問は足さない（FR-710）。impl-loop の「承認の範囲」に「対象の Issue の Status を In review に
  すること」を足す。spec-loop にも、起動を「渡した Issue の Status を In progress にすること」の承認とみなす、と書く。
- **Rationale**: 外に向けた操作は承認の範囲を明記する決まり（impl-loop の「承認の範囲」）。Issue の Status の 1 つの値だけで、
  元に戻せる（spec の Assumptions）。
