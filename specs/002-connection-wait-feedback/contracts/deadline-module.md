# Contract: `src/data/deadline.js`

Firebase と DOM に依存しない。時刻は `setTimeout` だけを使う（テストでは偽のタイマーで進める）。

## `CONNECTION_DEADLINE_MS`

`10_000`。幹事の操作で待つ時間の上限（spec の FR-103）。

## `class ConnectionTimeoutError extends Error`

- `code`: 常に `'timeout'`
- `message`: `'通信できないため保存できませんでした。電波の良い場所でもう一度お試しください。'`

## `withDeadline(promise, ms = CONNECTION_DEADLINE_MS) → Promise`

| 場合 | 結果 |
|---|---|
| `ms` 以内に `promise` が解決した | 同じ値で解決する |
| `ms` 以内に `promise` が失敗した | 同じエラーで失敗する（`ConnectionTimeoutError` に置き換えない） |
| `ms` たっても決まらない | `ConnectionTimeoutError` で失敗する |
| 上限のあとで `promise` が失敗した | 何も起きない（未処理の拒否にならない） |
| 上限のあとで `promise` が解決した | 何も起きない |

決まったあとはタイマーを止める（`clearTimeout`）。

## テスト（`tests/unit/deadline.test.js`、実装より先に書く）

上の表の 5 つの場合と、決まったあとにタイマーが残らないこと（`vi.getTimerCount()` が 0）。

## `admin-ops.js` での使い方

外向きの操作（`createEvent`、`updateEvent`、`addPlayer`、`updatePlayer`、`deletePlayer`、`renameFamily`、`addLane`、`renameLane`、
`deleteLane`、`ensureGameScores`、`setAssignment`、`addGame`、`deleteLastGame`）は、認証を待つ所から書き終わるまでの全体を
`withDeadline` で包む。入力の確かめ（日付が過去、ゲーム数の範囲など）は、通信を待たずにすぐ失敗させる（FR-106）。

`friendlyError(err)` は、`err.code === 'timeout'` のときに `err.message` を返す。
