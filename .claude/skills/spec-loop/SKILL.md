---
name: "spec-loop"
description: "GitHub Issue を受け取り、speckit の specify → clarify（ループ）→ plan → checklist → tasks → analyze（ループ）を、High 0 件・Medium 1 件以下になるまで進め、終わったら通知する。"
argument-hint: "<Issue 番号> [<Issue 番号>...]"
user-invocable: true
disable-model-invocation: true
---

## 入力

```text
$ARGUMENTS
```

Issue の番号（`#` はあってもなくてもよい。複数可）。無ければ止めて、番号を聞く。

## 共通の決まり

- **各段は既存の speckit のスキルを Skill ツールで呼ぶ**（`speckit-specify` など）。中身を写したり省いたりしない。
  それぞれのスキルの指示（フック、チェックリストの再確認など）にそのまま従う。
- **質問は毎回利用者に聞く**。clarify と checklist の質問は自分で答えを決めない。1 問ずつ AskUserQuestion で出し、
  推奨案を先頭の選択肢にして「(Recommended)」を付ける。出す直前に通知する（下記）。
- **通知**: `PushNotification`（遅延読み込みなら ToolSearch で `select:PushNotification` を先に読む）を、
  (a) 利用者の答えを待つ直前、(b) ループの終わり（完了・上限で打ち切り・失敗）で送る。
  200 字以内・1 行・マークダウン無し。先頭は「利用者が何をすればいいか」。例:
  - `spec-loop #5: clarify の質問 2/5 に答えてください`
  - `spec-loop #5 完了: analyze H0/M1。/impl-loop で実装へ`
  - `spec-loop #5 打ち切り: analyze 4 周で HIGH 2 件残り。確認してください`
  端末の前にいると送られないことがある。スマホに届くのは Remote Control がつながっているときだけ。
  「送られなかった」は失敗ではないので、やり直さずに先へ進む。
- **自分で決めないこと**: 憲章（`.specify/memory/constitution.md`）に反する・憲章を変える必要がある・
  実行時の依存を足す・有料の機能を使う・Issue の範囲を広げる/狭める、は AskUserQuestion で聞く（通知も送る）。
- **記録**: `FEATURE_DIR/loop-log.md` に、段ごとに 1 ブロック追記する（日時、段、周回、重要度の件数、直したこと、
  利用者が決めたこと）。中断や文脈の要約のあとに再開するときは、最初にこれを読み、終わった段は飛ばす。
- **上限**: clarify 3 周、analyze 4 周。上限に届いても基準を満たさなければ、そこで止め、残りの指摘を添えて通知する。
- **機能のディレクトリ**: 環境変数 `SPECIFY_FEATURE_DIRECTORY` は `.specify/feature.json` より優先され、`feature.json` も
  書き換える。新しく始めるときも再開のときも、`FEATURE_DIR` が決まったあと（1 の 2 または 4）は、speckit のスクリプトを
  動かす Bash の呼び出しごとに `SPECIFY_FEATURE_DIRECTORY=<FEATURE_DIR>` を付けて動かす（例:
  `SPECIFY_FEATURE_DIRECTORY=specs/005-foo .specify/scripts/bash/check-prerequisites.sh --json`）。空のままにすると
  `feature.json` を読むので、質問を待つ間に同じ作業ツリーで別の speckit が `feature.json` を書き換えると、別の機能を
  変えてしまう。Bash の呼び出しの間で環境変数は引き継がれないので、毎回付ける。
- 失敗したコマンドを成功と偽らない。数回直して駄目なら止めて、試したことと仮説を報告し、通知する。

## 手順

### 1. 準備

1. `gh issue view <N> --json number,title,body,labels,comments,state` で各 Issue を読む。閉じている Issue なら聞く。
2. **再開かどうかを先に見る**（`git status` の確かめと `main` への切り替えより前）: `specs/*/loop-log.md` のうち、
   記録の Issue 番号が同じで、記録のブランチが今のブランチと同じものを探す（ディレクトリ名はブランチ名と違ってよい。
   `loop-log.md` の最初のブロックには、Issue 番号・ブランチ・`FEATURE_DIR` を必ず書く）。見つかれば再開として扱う:
   - その `FEATURE_DIR` を `.specify/feature.json` の `feature_directory` に書く（specify を飛ばすので、後の speckit が
     別の機能を見ないように）。`SPECIFY_FEATURE_DIRECTORY` は、共通の決まりの「機能のディレクトリ」に従って確かめる。
   - `git status --porcelain` に差分があれば、`loop-log.md` の記録と照らして、このスキルが作った成果物か、利用者が
     中断中に変えたものかを分ける。`FEATURE_DIR` の外の変更や、記録に無い変更があれば、一覧を見せて、取り込んで
     後のコミットに含めてよいかを聞く（通知する）。
   - 取り込んだ利用者の変更があれば、それに頼る段を終わっていてもやり直す: `spec.md` が変わったら 3（clarify）から、
     `plan.md`・`data-model.md`・`contracts/` が変わったら 5（checklist）から、`tasks.md` が変わったら 7（analyze）から。
   - 3・4 を飛ばし、`loop-log.md` を読んで、終わった段を飛ばして続ける。`loop-log.md` に specify の終わりの記録が無い
     （specify の途中で止まった）とき: `FEATURE_DIR/spec.md` が無ければ specify をやり直す。**あれば specify を呼ばない**
     （`speckit-specify` は `spec.md` をテンプレートで書き直すので、途中の内容や利用者の変更が消える）。中身を見せて、
     足りない所を直して 3（clarify）から続けるか、どうするかを利用者に聞く（通知する）。
3. `git status --porcelain` が空でなければ止める（利用者の変更を混ぜない）。
4. `git switch main && git pull --ff-only` のあと、`specs/` の最大の番号 + 1 を 3 桁にし、Issue から短い英語の名前を作って
   `NNN-<short-name>` のブランチを切る（既存の `004-coderabbit-review` と同じ形）。
   `FEATURE_DIR` は `specs/<ブランチ名>` に決め、specify を呼ぶ前に `FEATURE_DIR/loop-log.md` を作って、最初のブロックに
   Issue 番号・ブランチ・`FEATURE_DIR`・「specify 開始」を書く（specify の途中で止まっても、2 で再開できるように）。
   `SPECIFY_FEATURE_DIRECTORY` に前の機能の値が残っていないかは、共通の決まりの「機能のディレクトリ」に従って確かめる。
5. TaskList（またはアプリの計画の一覧）に、下の 2〜8 の段を並べる。

### 2. specify

`speckit-specify` に、次の形で渡す（004 の spec.md の Input と同じ書き方）。ディレクトリが 1 で決めたものになるよう、
`SPECIFY_FEATURE_DIRECTORY` に `FEATURE_DIR` を指定したことを入力の最後に書き添える（`speckit-specify` は、利用者が
指定したこの値をそのまま使う）:

```
GitHub Issue #<N>「<タイトル>」に対応してください。

<本文>

<コメント（あれば、書いた人と一緒に）>
```

終わったら、`.specify/feature.json` が `FEATURE_DIR` を指していることを確かめ、`loop-log.md` に「specify 終わり」を書く。

### 3. clarify ループ（最大 3 周）

1. `speckit-clarify` を呼ぶ。質問は上の決まりどおり、毎回通知してから AskUserQuestion で聞く。
2. 1 周終わったら、clarify の分類（Clear / Partial / Missing）で残った項目それぞれに重要度を付ける:
   - **High**: データの形（data-model）、セキュリティルール、憲章、受け入れ条件（テストの書き方）が変わる
   - **Medium**: 画面のふるまい、エッジケース、エラー時の扱い、文言が変わる
   - **Low**: それ以外（言い回し、実装の方法の話）
3. High 0 件・Medium 1 件以下、または clarify が「No critical ambiguities」と答えたら抜ける。
   そうでなければ、残った High/Medium を引数に渡して、もう 1 周。

### 4. plan

`speckit-plan` を呼ぶ。

### 5. checklist

1. `speckit-checklist` を呼ぶ。テーマは Issue と spec から選ぶ（迷えば「requirements の品質、PR のレビュー向け」）。
   質問は clarify と同じく、通知してから AskUserQuestion で聞く。
2. カスタムのチェックリストの `[x]` は「レビューする人（利用者）が要件の質を認めた」という意味で、エージェントは
   評価を手伝うだけ（`speckit-checklist` の決まり）。そこで:
   1. 各項目を spec.md・plan.md と照らし、満たさない項目は spec.md / plan.md を直す（利用者の判断が要るものは聞く）。
   2. 項目ごとに「満たす/満たさない」と根拠（spec の節など）を一覧にして見せ、通知してから AskUserQuestion で承認を求める。
      AskUserQuestion は 1 回に 4 問・1 問に 4 つの選択肢までなので、項目を 4 つずつの問い（multiSelect で、承認する項目を
      選んでもらう）に分け、4 問を超えるときは何回かに分けて聞く。全項目の結果がそろうまで続ける。
   3. 利用者が承認した項目だけを `[x]` にし、結果を `loop-log.md` に書く。承認されなかった項目は、利用者の言うことに
      沿って直し、もう一度承認を求める。自分の判断だけで `[x]` にしない。
   （`speckit-implement` は未チェックがあると止まるので、ここで片付けておく。）

### 6. tasks

`speckit-tasks` を呼ぶ。

### 7. analyze ループ（最大 4 周）

1. `speckit-analyze` を呼ぶ（このスキルは読むだけで、ファイルを変えない）。
2. CRITICAL と HIGH が 0 件、MEDIUM が 1 件以下、かつ `FEATURE_DIR/checklists/` に未チェックの項目が 0 件なら抜ける。
   件数は基準を満たしたが未チェックの項目が残るときは、5 の 2 と同じく、直してから利用者に承認を求める
   （未チェックのまま終えない。analyze で spec.md・plan.md を直したときも、影響する項目は承認を求め直す）。
3. そうでなければ、CRITICAL・HIGH・MEDIUM の指摘を、表の Recommendation に沿って直す。
   - spec.md・plan.md・tasks.md・data-model.md（と contracts/）の食い違いを残さない（CLAUDE.md の決まり）。
   - 憲章とぶつかるものは CRITICAL。憲章を変える必要があるなら、ここでは直さず利用者に聞く。
   - LOW は直さなくてよい（手間が小さければ直してよい）。
4. もう 1 周。

### 8. 終わり

1. `FEATURE_DIR` の成果物と `loop-log.md` をコミットする（メッセージは日本語で、末尾に `(NNN)`、
   システムが指定する Co-Authored-By を付ける）。**push はしない**。
2. 通知を送る（完了なら最終の件数と次の一手 `/impl-loop`）。
3. 利用者への報告: Issue、ブランチ、各ループの周回と最終の件数、利用者が決めたこと、残った LOW・繰り越し、次の一手。
