# Data Model: loop 系のスキルで、Issue の Status を節目ごとに更新する

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

アプリのデータ（Firestore・localStorage）は変えない。ここでは、スクリプトが GitHub から読む形と、スクリプトの出力、記録の行の形を決める。

## 1. 読む形（snapshot）

`gh api graphql` で 1 回読み、次の形にそろえて `decideStatusChange` に渡す。

| フィールド | 型 | 意味 |
|---|---|---|
| `statuses` | `{ id, name, open }[]` または `null` | リポジトリの `planningStatuses` を表示の順で。`open` は `category.state === 'OPEN'`。Status が使えないリポジトリでは `null` |
| `issue.id` | string | Issue の Node ID（書くときに使う。記録には出さない） |
| `issue.open` | boolean | `state === 'OPEN'` |
| `issue.status` | string または `null` | 今の Status の名前（未設定なら `null`） |
| `issue.canSet` | boolean | `viewerCanSetStatus` |

Issue が見つからないとき（番号の誤り）は、読む段で `failed` にする（判定には渡さない）。

## 2. 目標（target）

`In progress`（spec-loop）と `In review`（impl-loop）のどちらか。比べるときは、前後の空白を除き、大文字・小文字を無視する（R703）。

## 3. 判定の結果

`decideStatusChange(snapshot, target)` は次のどれかを返す（上から順に当てはめる。表の詳細は [contracts/issue-status-script.md](./contracts/issue-status-script.md)）。

| `result` | `reason` | 条件 |
|---|---|---|
| `skipped` | `unavailable` | `statuses` が `null` か空 |
| `skipped` | `closed` | `issue.open` が `false` |
| `skipped` | `no-permission` | `issue.canSet` が `false` |
| `skipped` | `no-option` | 開いた選択肢に目標の名前が無い（閉じた選択肢にだけあるときも含む） |
| `skipped` | `already` | 今の値が目標と同じ |
| `skipped` | `not-forward` | 今の値が、開いた選択肢の並びで目標より後ろ |
| `change` | — | それ以外（今の値が未設定、目標より前、または開いた選択肢に無い名前） |

## 4. スクリプトの出力（1 行の JSON）

| フィールド | 型 | 意味 |
|---|---|---|
| `issue` | number | Issue 番号 |
| `result` | `changed` \| `skipped` \| `failed` | 変えた／飛ばした／失敗した |
| `reason` | string \| null | `skipped` と `failed` の理由のキー（3 の表と、`failed` では `not-found`・`no-permission`・`error`） |
| `message` | string | 日本語の 1 文（記録と報告にそのまま使える） |
| `from` | string \| null | 前の値 |
| `to` | string \| null | 後の値（`changed` のときだけ） |
| `hint` | string \| null | `no-permission` のとき、権限を足す手順（R705） |

書き込みが権限のエラーで失敗したときは `failed` / `no-permission`（`hint` 付き）、そのほかの失敗は `failed` / `error`（`message` にエラーの要点）。

## 5. 記録の行

その段の `loop-log.md` のブロックに、Issue ごとに 1 行:

- 変えた: `- Status: #8 Todo → In progress`
- 飛ばした・失敗した: `- Status: #8 飛ばした（<message>）`（`hint` があれば、続けて書く）

spec-loop は 1 の準備のブロックに書く。impl-loop は、PR を作る段（push のあと）なので `loop-log.md` には書かず、更新の直後に PR に 1 つコメントし
（レビューを待つ前。途中で止まっても記録が残るように）、終わりの PR のコメント（7 の 1）にも載せる。4 の 3 のコメントは `Issue の Status（4 の 3）:` で始め、再開のときにこの印で見分ける（7 の 1 などほかのコメントでは
この印を使わない。PR #16 のレビュー）（コミットされない記録が作業ツリーに残らないように。PR #16 のレビュー）。どちらも最後の報告に同じ内容を出す。
