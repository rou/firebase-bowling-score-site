# Contract: 送信待ちリストのつなぎの表示と、event-store の重ね方

## `createOutbox(deps)`（`src/data/outbox.js`）

今の deps（`eventId`・`storage`・`send`・`onResult`・`autoRetry`）に、任意の 2 つを足す。どれも渡さなければ、今の呼び出し方のまま動く。

| deps | 型 | 既定 | 意味 |
|---|---|---|---|
| `settleMs` | `number` | `30000` | つなぎの表示を終えるまでの時間（R1106） |
| `timers` | `{ set(fn, ms), clear(id) }` | `setTimeout` / `clearTimeout` | テストで時計を差し替えるため |

### 変える・足す API

| API | 返す値 | 決まり |
|---|---|---|
| `pendingFor(docId)` | `number[] \| null` | **変えない**。送信待ちのいちばん新しい `after`。つなぎの表示は含めない |
| `displayFor(docId)` | `number[] \| null` | 新しい。送信待ち → つなぎの表示 → `null` の順（data-model.md） |
| `observe(docId, rolls, { mine })` | `void` | 新しい。サーバーの確定した値が届いたことを知らせる。`mine`（既定 `true`）は、その更新をこの端末が書いたか。終える条件は R1105。終えたら `notify()`。送信中の op と同じ値の `mine` の更新なら、送信中にその書き込みが届いたと覚える（R1104） |
| `pending()` | `Op[]` | **変えない**（状態の帯の件数。つなぎの表示は数えない） |

### `doFlush` の順番（R1103）

1. `send(op)` が `written` → つなぎの表示を置く（送信中にその書き込みが届いていたら置かずに終える。R1104）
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
- `store.onScoreChange((ch) => { if (!ch.hasPendingWrites && !ch.fromCache) outbox.observe(ch.docId, ch.rolls, { mine: ch.updatedBy === currentUid() }); })`（uid が無いときは `mine: false`）。
- `serverRolls` は渡さない（PR #22 のレビューでやめた。research.md の R1104）。
  `watchConflicts` より前に付けても後に付けても、通知の条件（`pendingFor`）は変わらない。
