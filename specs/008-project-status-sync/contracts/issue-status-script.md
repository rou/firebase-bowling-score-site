# Contract: `issue-status.mjs`

**Feature**: [../spec.md](../spec.md) | **Data model**: [../data-model.md](../data-model.md) | **Research**: R702〜R706

## 呼び方

```bash
node .claude/skills/spec-loop/issue-status.mjs <Issue 番号> "<目標の名前>"
```

- リポジトリは、今のディレクトリの `gh repo view` で決める。
- 標準出力に 1 行の JSON（[data-model.md](../data-model.md) の 4）。
- 終了コード: 引数の誤り（番号が正の整数でない、目標が空）だけ 2。それ以外（`changed`・`skipped`・`failed`）は 0。
- 書き込みは 1 回だけ試す。やり直さない（FR-706）。

## 書き出すもの

- `decideStatusChange(snapshot, target)`: 純粋関数（GitHub・時刻・環境に依存しない）。`{ action: 'change', statusId, from, to }` か
  `{ action: 'skip', reason, from }` を返す。
- `normalizeName(name)`: 前後の空白を除き、小文字にする。
- `skipMessage(reason, target, from)`: 飛ばした理由の日本語の 1 文（出力の `message`）。
- 直接動かしたとき（`import.meta.url` が実行したファイル）だけ、gh を呼ぶ。テストからの import では gh を呼ばない。

## 判定の表（テストはこの全行を書く）

前提の選択肢: Backlog・Todo・In progress・In review（開いた）、Done・Not planned・Duplicate（閉じた）。目標は特に断らなければ `In progress`。

| # | 状況 | 結果 |
|---|---|---|
| D1 | `statuses` が `null` | skip / `unavailable` |
| D2 | `statuses` が空 | skip / `unavailable` |
| D3 | Issue が閉じている（Status は Done） | skip / `closed` |
| D4 | `canSet` が `false` | skip / `no-permission` |
| D5 | 目標 `Waiting` が無い | skip / `no-option` |
| D6 | 目標 `Done`（閉じた選択肢にだけある） | skip / `no-option` |
| D7 | 今が `In progress`、目標 `In progress` | skip / `already` |
| D8 | 今が `In review`、目標 `In progress` | skip / `not-forward` |
| D9 | 今が `Todo`、目標 `In progress` | change（to `In progress`、statusId は In progress の id） |
| D10 | 今が未設定（`null`） | change |
| D11 | 今が `Backlog`、目標 `In review` | change |
| D12 | 今が `In progress`、目標 `In review` | change |
| D13 | 目標 ` in Progress `（空白と大文字・小文字が違う） | change（to は GitHub の名前 `In progress`） |
| D14 | 今が開いた選択肢に無い名前（preview の変更などで消えた） | change |
| D15 | D1 と D3 と D4 が同時 | skip / `unavailable`（表の上から当てはめる） |

## 読み書きの失敗（gh の部分。手で確かめる）

| 状況 | 出力 |
|---|---|
| Issue が見つからない | failed / `not-found` |
| `gh` が無い・認証されていない・通信できない | failed / `error`（`message` にエラーの要点） |
| 書き込みが権限のエラー | failed / `no-permission`（`hint` 付き） |
| 書き込みが成功 | changed（`from`・`to`） |
