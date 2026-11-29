---
name: "impl-loop"
description: "今の機能のブランチで speckit-implement → speckit-converge（ループ）を進め、DRAFT の PR を作り、CodeRabbit のレビューと対応を未対応 0 件まで繰り返し、終わったら通知する。"
argument-hint: "[既存の PR 番号（あれば、レビューのループから再開）]"
user-invocable: true
disable-model-invocation: true
---

## 入力

```text
$ARGUMENTS
```

空なら最初から。PR 番号があれば、その PR のレビューを待つところ（手順 5）から再開する。
レビューの途中で止まっていることがあるので、手順 6 へ直接は進まない（`open-threads.sh` は、レビューの途中でも
`open_count: 0` を返す）。
再開したときは 4 を通らないので、Issue の Status は変えない。7 の 1・7 の 3 に載せる Status の結果は、PR のコメントのうち
`Issue の Status（4 の 3）:` で始まるもの（4 の 3 の記録の印。ほかのコメントでは使わない）を `gh pr view <PR> --json comments` で読んで使う。
この印のコメントは PR を新しく作ったとき（4 の 3）だけ書くので、1 つの PR に 1 つのはず。複数あれば、いちばん新しいものを使う。
見つからなければ「この実行では Status を扱っていない」と書く。

## 承認の範囲

利用者がこのスキルを起動したことを、次の操作の承認とみなす:
**今の機能のブランチへの push、DRAFT の PR の作成と本文の更新、PR のスレッドへの返信と、対応したスレッドの解決（resolve）、
PR の `Closes #N` の Issue の Status を In review にすることと、その結果の PR へのコメント（4 の 3）。**

次の操作はしない: force-push、`main` への push、マージ、PR を Ready にする、`firebase deploy`、Issue を閉じる。
上の範囲の外の操作が要るときは、通知してから利用者に聞く。

## 共通の決まり

- **各段は既存の speckit のスキルを Skill ツールで呼ぶ**（`speckit-implement`・`speckit-converge`）。中身を写したり省いたりしない。
- **通知**: `PushNotification`（遅延読み込みなら ToolSearch で `select:PushNotification` を先に読む）を、
  (a) 利用者の答えを待つ直前、(b) ループの終わり（完了・上限で打ち切り・失敗）で送る。
  200 字以内・1 行・マークダウン無し。先頭は「利用者が何をすればいいか」。例:
  - `impl-loop PR #7: CodeRabbit の指摘 0 件。DRAFT のまま。確認して Ready に`
  - `impl-loop PR #7: 指摘 1 件は仕様の判断が要ります。答えてください`
  - `impl-loop: test:e2e が 2 件落ちて止まりました`
  端末の前にいると送られないことがある。スマホに届くのは Remote Control がつながっているときだけ。
  「送られなかった」は失敗ではないので、やり直さずに先へ進む。
- **自分で決めないこと**: 憲章に反する・憲章を変える・実行時の依存を足す・有料の機能を使う・仕様の範囲を変える、
  は通知してから AskUserQuestion で聞く。
- **記録**: `FEATURE_DIR/loop-log.md` に、段ごとに追記する（日時、段、周回、件数、コミット、返信したスレッド）。ただし、4 の 1 の push のあとは、6 の 3 で
  コミットするときにだけ、そのコミットに含めて追記する（push のあとに書いてコミットしないと、作業ツリーに残り、次の作業の邪魔になる）。
  7 の終わりの結果は書かない（7 の 1）。
  再開するときは最初にこれを読み、終わった段は飛ばす。
- **上限**: converge 3 周、レビュー 5 往復。基準に届かなければ止めて、残りを添えて通知する。
- **テスト**: 完了と言う前に `npm run test:unit` と `npm run test:rules` を通す。画面（`src/ui/`・`index.html`・CSS・
  `src/main.js` など）に関わる変更なら `npm run test:e2e` も通す。落ちたら範囲を限って数回直す。
  それでも駄目なら止めて、試したこと・起きたこと・仮説を報告し、通知する。落ちたテストを成功と偽らない。
- **Issue の Status の更新**: `/spec-loop` の共通の決まりの「Issue の Status の更新」と同じ決まりに従う（共有のスクリプト
  `.claude/skills/spec-loop/issue-status.mjs` を使う、`result` が何でもループを続ける、質問も通知も足さない、やり直さない、
  記録の行の形、戻さない、Done など閉じた Issue の Status は付けない、ID を書かない、GitHub Projects は扱わない）。
- **コミット**: メッセージは日本語、末尾に `（NNN）`（機能の番号）、システムが指定する Co-Authored-By を付ける。
  秘密の値（`.env*`、`.firebaserc`）はコミットしない。

## 手順

### 1. 準備

1. 今のブランチが `main` ではなく、`.specify/feature.json` の `FEATURE_DIR` に `tasks.md` がある。無ければ止めて、
   先に `/spec-loop` を勧める。
2. `gh auth status` が通る。
3. `FEATURE_DIR/checklists/` に未チェックの項目があれば、一覧を見せて、進めるかを聞く（通知する）。
4. 計画の一覧に、下の 2〜7 の段を並べる。

### 2. implement

`speckit-implement` を呼ぶ（チェックリストの確認で止まったら、3 の答えに従う）。
人の手が要るタスク（実機での確認、本番のプロジェクトでの作業、利用者のアカウントが要る作業）は飛ばし、
`loop-log.md` に「手での確認の残り」として書く。終わったらテストを通してコミットする。

### 3. converge ループ（最大 3 周）

1. `speckit-converge` を呼ぶ。
2. CRITICAL と HIGH が 0 件、MEDIUM が 1 件以下なら抜ける（「手での確認の残り」は数えない）。
3. そうでなければ、tasks.md に足されたタスクを `speckit-implement` でこなし、テストを通してコミットし、もう 1 周。

### 4. PR を作る

1. `git push -u origin HEAD`。
2. 同じブランチの PR がまだ無ければ `gh pr create --draft --base main` で作る。本文（日本語）:
   - 要約（何を・なぜ）と `Closes #<Issue 番号>`（spec.md の Input から拾う）
   - 主な変更
   - テストの結果（実行したコマンドと結果）
   - 手での確認の残り（チェックボックスで）
   - 末尾にシステムが指定する署名
3. 2 で PR を**新しく作ったときだけ**、本文の `Closes #N` と同じ番号で
   `node .claude/skills/spec-loop/issue-status.mjs <N> "In review"` を動かす。PR がすでにあって作らなかったときは動かさず、
   「PR がすでにあったので変えなかった」を結果とする（PR へのコメントはしない。7 の 1・7 の 3 に載せる）。
   番号が拾えなかったときは動かさず、「Issue 番号が拾えなかったので飛ばした」を結果とする。結果は `loop-log.md` に書かず
   （4 の 1 の push のあとなので。共通の決まりの「記録」）、**すぐに** PR に 1 つコメントする（`gh pr comment <PR> --body ...`。
   本文は `Issue の Status（4 の 3）: #N <from> → <to>` か `Issue の Status（4 の 3）: #N 飛ばした（<message>）`、`hint` があれば続けて書く。
   この頭の印は、再開のときに 4 の 3 の記録を見分けるためのもので、7 の 1 などほかのコメントでは使わない）。
   5 で止まっても記録が残るように、レビューを待つ前に行う。7 の 1 の PR のコメントと 7 の 3 の報告にも載せる。
   途中で止まるときも、止まったことの報告に載せる。GitHub は、PR を Issue に結び付けると Issue を自動で In review にすることがあり、
   そのときの結果は「すでに『In review』なので、変えなかった」（`skipped`・`already`）になる。失敗ではない。
4. デスクトップアプリで動いているなら、PR の監視の道具（`ccd_pr` の `get_status`／`bind_pr`）で PR を結び付けてよい。
   ただし Auto-fix は有効にしない（レビュー対応はこのスキルが行う）。

### 5. レビューを待つ

`.claude/skills/impl-loop/wait-coderabbit.sh <PR>` を **Bash の `run_in_background`** で動かし、終わりの知らせを待つ
（自分で sleep やポーリングをしない）。

- 出力の `result` が `done`: 出力の `head` を覚えて 6 へ。`review` が `null` なら、HEAD への新しい指摘は無い。
- `not_reviewed`（終了コード 3）: check run は終わったが、レビューをしていない（`check.title` に理由がある。
  回数の制限・スキップ・失敗など）。1 度だけ PR に `@coderabbitai review` とコメントして頼み直し、もう一度待つ。
  それでも `not_reviewed` なら、止めて通知する。
- `timeout`（20 分）: CodeRabbit が動いていない恐れがある。1 度だけ PR に `@coderabbitai review` とコメントして頼み直し、
  もう一度待つ。それでも `timeout` なら、止めて通知する。
- 頼み直すときは、コメントする直前に `date -u +%Y-%m-%dT%H:%M:%SZ` で時刻を取り、`wait-coderabbit.sh <PR> 1200 <時刻>`
  と 3 つ目の引数に渡して待つ（頼み直す前の、終わった check run を読み直さないため）。新しい run が現れなければ `timeout` になる。
- 終了コード 1（gh の失敗）: 原因を調べ、直らなければ止めて通知する。

### 6. レビューと対応のループ（最大 5 往復）

1. `.claude/skills/impl-loop/open-threads.sh <PR>` で、未対応のスレッド（`threads`）と HEAD へのレビューの本文
   （`latest_review`）を読む。本文の「Nitpick comments」「Outside diff range comments」も指摘として扱う
   （スレッドが無いので、返信は PR へのコメントにまとめる）。
2. 指摘ごとに判断する。根拠は憲章、spec.md・plan.md・data-model.md、CLAUDE.md、prototype は変えない、など。
   CodeRabbit の指摘をうのみにせず、コードを読んで本当に問題かを確かめる。
   - **対応する**: 直す。spec・plan と食い違うなら、そちらも直す。
   - **対応しない**: 理由を 1〜3 文で書く（例: 憲章でこう決めている、仕様の範囲の外、誤検知）。
   - **判断がつかない・仕様が変わる**: 通知してから利用者に聞く。
3. 対応したものがあれば、テストを通し、まとめて 1 つのコミットにして push する。
4. 返信する（日本語）。
   - スレッドの指摘: `gh api repos/{owner}/{repo}/pulls/<PR>/comments/<first_comment_id>/replies -f body=...`
     対応したなら「<短い SHA> で直しました。<何をどう直したか 1 文>」、対応しないなら理由。
     対応したスレッドは GraphQL の `resolveReviewThread` で解決してよい。対応しないスレッドは解決しない
     （CodeRabbit の返事を待つ）。
   - 本文の Nitpick などは、PR に 1 つのコメントにまとめて、指摘ごとに対応/不要と理由を書く。
5. CodeRabbit が返信に反論してきたら（スレッドの最後が CodeRabbit になる）、もう 1 度考え直す。
   同じスレッドで 2 回食い違ったら、利用者に返す（通知する）。
6. push したら 5 に戻って待つ。push しなかった（返信だけ）なら、CodeRabbit の返事を待つために 5 分ほど空けて
   （`run_in_background` で `sleep 300` を動かす）から 1 に戻る。
   `waiting`（「対応しない」と返信して、CodeRabbit の返事がまだのスレッド）が 2 回続けて空かなければ、
   そのスレッドを添えて利用者に返す（通知する）。
7. **終わりの条件**: `open-threads.sh` の `open_count` と `waiting_count` が 0、かつ HEAD へのレビューに未対応の指摘が無い、かつ
   `open-threads.sh` の `head` が、5 で最後に待った `wait-coderabbit.sh` の `head` と同じ。
   違えば（ほかの人が push したなど）、新しい HEAD はまだレビューされていないので 5 に戻る。

### 7. 終わり

1. 終わりの条件を満たしたあとは push しない（push するとレビューがもう 1 周始まる）。最後の結果は `loop-log.md` に
   書かない（コミットされないまま作業ツリーに残り、次の作業の邪魔になるため）。代わりに、結果のまとめ（往復の回数、
   対応した/しなかった指摘の数、手での確認の残り、4 の 3 の Issue の Status の結果）を PR に 1 つコメントする。記録はこのコメントが正。
   Status の結果は「Status の結果（4 の 3）: …」のように書き、4 の 3 の印（`Issue の Status（4 の 3）:` で始まる形）は使わない。
2. PR は DRAFT のまま。通知を送る（PR 番号、往復の回数、残り、「確認して Ready に」）。
3. 利用者への報告: PR のリンク、converge とレビューの周回、対応した/しなかった指摘の数とおもなもの、テストの結果、
   手での確認の残り、Issue の Status（4 の 3 の結果。変えた前後の値、または飛ばした理由と `hint`）。打ち切り・失敗で
   終わるときも、Status は戻さず、そのときの値を書く。
