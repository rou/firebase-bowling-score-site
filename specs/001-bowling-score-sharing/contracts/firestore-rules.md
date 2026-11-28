# Contract: Firestore セキュリティルール（`firestore.rules`）

データの形は [data-model.md](../data-model.md) のとおり。ルールのテストは、`tests/rules/` に
`@firebase/rules-unit-testing` と Emulator で書く（憲章 VII）。表の行ごとに、許可と拒否の両方を
確かめるテストを 1 本以上書く。

## 共通の条件

- `isSignedIn()`: `request.auth != null`（匿名でよい）
- `isWritable(eventId)`: `request.time < get(/databases/$(database)/documents/events/$(eventId)).data.writableUntil`
- 読み取りには認証を求めない。参加用 URL を知っていれば見られる（FR-035）。

## 許可と拒否

| 対象 | 操作 | 許可する条件 | 拒否を確かめるテストの例 |
|---|---|---|---|
| `events/{id}` | get | いつでも | — |
| `events/{id}` | list | 拒否 | イベントの一覧の取得 |
| `events/{id}` | create | サインイン済み、フィールドが data-model のとおり、`createdAt == request.time`、`request.time < writableUntil <= request.time + 400 日` | 未サインイン、余分なフィールド、`writableUntil` が 401 日後、`gameCount` が 0 や 11 |
| `events/{id}` | update | サインイン済み、`isWritable`、`createdAt`・`writableUntil` は変えない、`gameCount` は 1〜10、`lanes` は 10 本以下 | 期限後の更新、`writableUntil` の延長、`lanes` が 11 本 |
| `events/{id}` | delete | 拒否（FR-001a） | イベントの削除 |
| `players/{pid}` | get, list | いつでも | — |
| `players/{pid}` | create, update | サインイン済み、`isWritable`、フィールドと文字数・範囲が data-model のとおり | 名前が 21 文字、`handicap` が −1 や 301、期限後 |
| `players/{pid}` | delete | サインイン済み、`isWritable` | 期限後の削除 |
| `scores/{sid}` | get, list | いつでも | — |
| `scores/{sid}` | create, update | サインイン済み、`isWritable`、ゲーム 2 以降の作成（`ensureGameScores`）も同じ条件、`sid == playerId + '_' + game`、`1 <= game <= gameCount`、`rolls` は list で長さ 21 以下・各要素が 0〜10 の整数、`updatedAt == request.time`、`updatedBy == request.auth.uid`、`handicap` は 0〜300 | `rolls` に 11・−1・1.5・文字列、長さ 22、`game` が `gameCount` より大きい、ID と中身の不一致、`updatedBy` が他人の uid、期限後 |
| `scores/{sid}` | delete | サインイン済み、`isWritable`、`rolls` が空（ゲームの削除、R14）、またはメンバーの削除に伴うもの | 投球のあるゲームのスコアの単独の削除 |
| collection group | すべて | 拒否 | `collectionGroup('scores')` の読み取り |
| イベントをまたぐ書き込み | — | 拒否（パスで分かれる） | イベント A の `scores` に、イベント B の `gameCount` でしか通らない `game` を書く。イベント A の `players` の書き込みで、イベント B のデータが変わらないこと（憲章 VII） |

## 補足

- `rolls` の各要素の確認: ルールにはループが無いので、長さ 21 までの添字を `rolls.size() <= i || isPin(rolls[i])` の
  形で書き並べる。並びの正しさ（1 フレームで 10 本を超えないなど）は確かめない（[research.md](../research.md) の R12）。
- メンバーの削除に伴うスコアの削除: 1 回のバッチで消すので、ルールの中では
  `!exists(/…/players/$(playerId))` の後の状態（`existsAfter`）で、メンバーが消えることを条件にする。
- ルールの中の `get()` と `existsAfter()` は、読み取り 1 回として課金される（[research.md](../research.md) の R15 に計上済み）。
