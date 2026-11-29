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
  カスタムのチェックリストの承認は、この「質問」に当たらない（5 の 2 で、エージェントが判定して `[x]` にする）。
  `speckit-checklist` が出すテーマなどの質問は、これまでどおり聞く。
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
- **Issue の Status の更新**（008）: 変えるのは Issue そのものの Status（GitHub の Issue statuses）だけで、GitHub Projects は
  扱わない。利用者が `/spec-loop` を起動したことを、渡した各 Issue の Status を In progress にすることの承認とみなす。
  - 読み書きと判定は、共有のスクリプト `node .claude/skills/spec-loop/issue-status.mjs <N> "<目標>"` だけで行う
    （`/impl-loop` も同じものを使う）。ID を手順や記録に書かない。毎回、名前と番号から引く。
  - 出力は 1 行の JSON（`result` は `changed`・`skipped`・`failed`）。**`result` が何でもループを続ける**。Status のために
    質問も通知も足さない。やり直さない。
  - 記録は、その段の `loop-log.md` のブロックに、Issue ごとに 1 行:
    `changed` なら `- Status: #N <from> → <to>`、それ以外は `- Status: #N 飛ばした（<message>）`。
    `hint` があれば（権限が足りないとき。足す手順が入っている）、同じ行に続けて書く。同じ内容を最後の報告にも出す。
  - ループが打ち切り・失敗で終わっても、変えた Status は戻さない。Done など閉じた Issue の Status は付けない
    （Issue が閉じたときに GitHub が付ける）。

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
     `plan.md`・`data-model.md`・`contracts/`・`research.md` が変わったら 5（checklist）から、`tasks.md` が変わったら 7（analyze）から。
     `checklists/` の項目の文が変わったら、その項目は記録の判定を使い回さずに判定し直し、`[x]` を付ける前に利用者に
     確かめる（通知する。記録の判定は変わる前の文に対するものなので）。チェックリストの判定の使い回しと、利用者が外した `[x]` の扱いは、5 の 2 の 5 に従う。
   - Issue の Status は変えない（ブランチを切った節目は、もう過ぎているため。4 の最後の手順も飛ばす）。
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
   `loop-log.md` を作ったら、specify を呼ぶ前に、渡した各 Issue について
   `node .claude/skills/spec-loop/issue-status.mjs <N> "In progress"` を動かし、結果を最初のブロックに書く（共通の決まりの
   「Issue の Status の更新」の形）。1 つが `failed` でも、ほかの Issue も動かす。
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
2. カスタムのチェックリスト（`FEATURE_DIR/checklists/` の `requirements.md` 以外）の項目を、エージェントが判定して
   `[x]` にする。

   **委任（`speckit-checklist` の決まりとの関係）**: `speckit-checklist` では、`[x]` は「レビューする人が要件の質を
   認めた」という意味で、エージェントはレビューする人に明示的に頼まれたときだけ評価を手伝う。生成の段では項目を
   `[x]` にしない。spec-loop では、利用者が `/spec-loop` を起動したことを、レビューする人（利用者）からの明示的な依頼と
   みなし、項目を判定することと、満たすと判断した項目を `[x]` にすることの両方を任されたとする（生成のあとの別の段で
   判定するので、生成の決まりには反しない）。委任の範囲:
   - spec-loop の中だけ。spec-loop を使わずに `speckit-checklist` を呼んだときは、元の決まりに従う。
   - 憲章・Issue の範囲・実行時の依存・有料の機能に関わる判断が要る項目と、直しても満たせない項目は除く（下の 4）。
   - 利用者が外した `[x]` は、エージェントの判定だけで戻さない（下の 5）。

   手順:
   1. 各項目を spec.md・plan.md（関わるなら data-model.md・contracts/・research.md）と照らして判定する。根拠は、
      基準を満たす所を節の名前か FR・SC・R の番号で示す。
   2. 満たさない項目は、spec.md / plan.md（関わるなら data-model.md・contracts/）を直し、食い違いを残さない。
      直したあとの内容で判定し直す。あわせて、すでに判定した項目のうち、直した所が根拠に入る項目と、直した所が
      項目の対象に入る項目も判定し直す（後の項目のための直しで、先の項目の判定が古くならないように）。
   3. 満たす項目（直して満たした項目を含む）は、利用者に承認を求めずに `[x]` にする。ただし 4 に当たる項目は除く。
      `[x]` にする前に、その項目の判定の行（下の 7 の形。`[x]` にすることを示す）を `loop-log.md` に書き、そのあとで
      `[x]` にする（どこで止まっても、記録の無い `[x]` が残らないように。書いたあと `[x]` にする前に止まった項目は、
      5 では利用者が外したものと見分けがつかないので、聞く側に倒れる）。
   4. 判定そのもの、または直すのに、上の委任の範囲の外の判断（憲章・Issue の範囲・実行時の依存・有料の機能）が要る
      項目（直さずに満たしているように見えても、たとえば有料の機能を使ってよいかを問う項目）と、直しても満たせない項目（この機能に当てはまらないなど）は、
      `[x]` にせず、項目と理由を添えて、通知してから AskUserQuestion で聞く。答えの扱い:
      - 直し方が示されたら、それに沿って直し、判定し直して `[x]` にする。
      - 「当てはまらない」などの理由で認められたら、その理由を記録に書いて `[x]` にする（利用者の承認による `[x]`）。
      - `[ ]` のまま残すと決まったら、spec-loop は完了ではなく打ち切りとして終え、その項目を報告と通知に添える。
   5. 再開のとき: 記録に判定がある項目は、その項目の根拠に関わるファイル（spec.md・plan.md・data-model.md・
      contracts/・research.md）がその後変わっていなければ、判定をやり直さなくてよい（どれかが変わっていれば判定し直す）。
      利用者が外した `[x]`: 再開のときと、7 の analyze の各周の初めに、記録では `[x]` にした（または `[x]` に戻した）のに
      ファイルでは `[ ]` の項目を探す。あれば利用者が外したものとみなし、`[x]` に戻さずに聞く（通知する）。
   6. チェックリストのファイルの冒頭の説明（`**Review Ownership**` などの行）のすぐあとに、次の 1 行を足す
      （1 ファイルに 1 行。項目の文と元の説明は変えない）:
      `**承認**: spec-loop の委任のもと、エージェントが spec.md・plan.md と照らして判定し、満たす項目を [x] にした（判定と根拠は loop-log.md の「<日付> checklist」）。`
   7. `loop-log.md` の checklist のブロックに、作ったファイル名・項目の数・テーマ、直した所（ファイルと節、何を足したか）、
      判定の一覧（項目ごとに 1 行: `CHK### — <満たす | 直して満たした | 利用者に聞いた> — <根拠>`。聞いた項目には答えを添える）、
      承認した件数／全件数、利用者が決めたことを書く。
   （`/impl-loop` の準備と `speckit-implement` は、未チェックがあると止まるので、ここで片付けておく。）

### 6. tasks

`speckit-tasks` を呼ぶ。

### 7. analyze ループ（最大 4 周）

1. `speckit-analyze` を呼ぶ（このスキルは読むだけで、ファイルを変えない）。
2. CRITICAL と HIGH が 0 件、MEDIUM が 1 件以下、かつ `FEATURE_DIR/checklists/` に未チェックの項目が 0 件なら抜ける。
   件数は基準を満たしたが未チェックの項目が残るときは、未チェックのまま終えない:
   - カスタムのチェックリストの項目は、5 の 2 と同じく判定し、直してから `[x]` にする。
   - `requirements.md` の項目（5 の 2 の対象の外）は、`speckit-clarify` の「Re-validate Spec Quality Checklist」と同じく、
     spec.md と照らして判定し、満たさなければ spec.md を直してから `[x]` にする（この仕様の品質のチェックリストは、
     もともとエージェントが検証する決まり）。直すのに利用者の判断が要る、または直しても満たせないときは、理由を
     添えて打ち切りとして抜け、8 へ進む。
   - どちらの項目のためでも、spec.md・plan.md（と data-model.md・contracts/・research.md）を直したら、下の
     「判定し直し」をしてから 4 へ進み、analyze をもう 1 周する（直す前の analyze の件数で抜けない。直したことで
     新しい食い違いや、足りないタスクが出ていないかを確かめるため。この周も上限に数える）。
   5 の 2 の 4 で、利用者が `[ ]` のまま残すと決めた項目があるときは、件数の基準を満たした時点で、未チェックの条件を
   待たずに打ち切りとして抜け、8 へ進む（その項目を報告と通知に添える）。
3. そうでなければ、CRITICAL・HIGH・MEDIUM の指摘を、表の Recommendation に沿って直す。
   - spec.md・plan.md・tasks.md・data-model.md（と contracts/）の食い違いを残さない（CLAUDE.md の決まり）。
   - 憲章とぶつかるものは CRITICAL。憲章を変える必要があるなら、ここでは直さず利用者に聞く。
   - LOW は直さなくてよい（手間が小さければ直してよい）。
   - 直し終えたら、次の周の analyze（と 2 の抜ける条件の判定）より前に、下の「判定し直し」をする。

   **判定し直し**（7 の 2 でチェックリストの項目のために spec.md・plan.md などを直したときと、7 の 3 で直したあとに行う）:
   spec.md・plan.md（と data-model.md・contracts/・research.md）を直したなら、直した所を各項目の根拠と照らし、
   根拠の所を変えた項目と、変えた所が項目の対象に入る項目を判定し直す。満たしていても、直した内容のために判定そのものに
委任の範囲の外の判断が要るようになった項目（たとえば有料の機能を使うことになった）は、`[ ]` にして 5 の 2 の 4 のとおり
聞く（`[x]` のまま残さない）。満たさなくなったら `[ ]` にし、5 の 2 の 2〜4 と
   同じく扱う: 直せるなら直して `[x]` に戻す。ただし `[x]` に戻す直前に、記録とファイルを見比べ、この判定し直しで
   エージェントが `[ ]` にしたのではない（利用者が外した）項目なら、戻さずに聞く（5 の 2 の 5）。戻すときも、記録の行を先に書いてから `[x]` にする（5 の 2 の 3）。直すのに委任の範囲の外の判断が要る、または直しても満たせないなら、
   `[x]` に戻さず、5 の 2 の 4 のとおり通知してから聞き、答えに従う（`[ ]` のまま残すなら打ち切り）。判定し直した項目と
   結果（5 の 2 の 7 と同じ 1 行の形、印を変えたか）を、その周の analyze の記録に書く。tasks.md だけを直した周は
   判定し直さない（カスタムのチェックリストは要件の質を見るため）。
4. もう 1 周。

### 8. 終わり

1. `FEATURE_DIR` の成果物と `loop-log.md` をコミットする（メッセージは日本語で、末尾に `(NNN)`、
   システムが指定する Co-Authored-By を付ける）。**push はしない**。
2. 通知を送る（完了なら最終の件数と次の一手 `/impl-loop`）。
3. 利用者への報告: Issue、ブランチ、各ループの周回と最終の件数、利用者が決めたこと、残った LOW・繰り越し、次の一手。
   チェックリストについては、全項目を並べず、次を載せる: ファイルごとの承認した件数／全件数、spec.md / plan.md を
   直して満たした項目（番号・根拠・直した所。無ければ「無し」）、利用者に聞いた項目と答え（あれば）、全項目の判定がある
   `loop-log.md` のブロック（「<日付> checklist」）。
   Issue の Status については、1 の 4 の結果（Issue ごとに、変えた前後の値、または飛ばした理由と `hint`）を載せる。
   打ち切り・失敗で終わるときも同じく載せ、Status は戻していないことを書く。
