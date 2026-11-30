# Contract: 送信待ちリストのつなぎの表示と、event-store の重ね方

## `createOutbox(deps)`（`src/data/outbox.js`）

今の deps（`eventId`・`storage`・`send`・`onResult`・`autoRetry`）に、任意の 2 つを足す。どれも渡さなければ、今の呼び出し方のまま動く。

| deps | 型 | 既定 | 意味 |
|---|---|---|---|
| `settleMs` | `number` | `30000` | つなぎの表示を終えるまでの時間（R1106） |
| `timers` | `{ set(fn, ms), clear(id) }` | `setTimeout` / `clearTimeout` | テストで時計を差し替えるため |

### `send` の結果（`src/data/firestore-sender.js`）

`{ status: 'written', replaced, base }` の `base` を足す。トランザクションで読んだ書く前の `updatedAt` を `versionOf()` で数にしたもの
（無ければ `null`。そのときは、どの版の更新でも終える）。

### `versionOf(ts)`（`src/data/event-store.js`）

Firestore の Timestamp を `seconds * 1e6 + floor(nanoseconds / 1000)`（マイクロ秒）にする。値はミリ秒の精度（`REQUEST_TIME`）なので、同じになることがある（R1104）。無ければ `null`。`ScoreChange` に `version` として付ける。

### 変える・足す API

| API | 返す値 | 決まり |
|---|---|---|
| `pendingFor(docId)` | `number[] \| null` | **変えない**。送信待ちのいちばん新しい `after`。つなぎの表示は含めない |
| `displayFor(docId)` | `number[] \| null` | 新しい。送信待ち → つなぎの表示 → `null` の順（data-model.md） |
| `observe(docId, version, rolls)` | `void` | 新しい。サーバーの確定した更新が届いたことを、その版と値と一緒に知らせる。版を覚え、つなぎの表示の `base` より新しいか、`base` と同じで値がつなぎの表示と同じなら終えて `notify()`（R1104・R1105） |
| `pending()` | `Op[]` | **変えない**（状態の帯の件数。つなぎの表示は数えない） |

### `doFlush` の順番（R1103）

1. `send(op)` が `written` → 結果の `base`（書く前の版）でつなぎの表示を置く（`base` より新しい版がもう届いていたら置かずに終える。R1104）
2. op を外して保存し、`lastWritten` を更新する（今と同じ）
3. `notify()`（1 回）
4. `onResult(op, res)`（今と同じ）

## `getEventStore(eventId).setOverlay(rollsFn, pendingFn)`（`src/data/event-store.js`）

| 引数 | 使う所 | 意味 |
|---|---|---|
| `rollsFn(docId)` | `rollsOf(docId)` | 表示に使う値。`null` ならサーバーの値 |
| `pendingFn(docId)` | `isPending(docId)` | `null` でなければ「送信待ち」。省いたら `rollsFn` を使う（今のふるまい） |

## `getSession(eventId)`（`src/data/session.js`）

- `store.setOverlay((id) => outbox.displayFor(id), (id) => outbox.pendingFor(id))`。
- `store.onScoreChange((ch) => { if (!ch.hasPendingWrites && !ch.fromCache && ch.version !== null) outbox.observe(ch.docId, ch.version, ch.rolls); })`。
- `serverRolls` は渡さない（PR #22 のレビューでやめた。research.md の R1104）。
  `watchConflicts` より前に付けても後に付けても、通知の条件（`pendingFor`）は変わらない。
