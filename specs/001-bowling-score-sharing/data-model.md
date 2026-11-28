# Data Model: ボウリングスコア共有アプリ

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

利用者が指定したデータ構造を土台にしている。仕様を満たすために足した項目には **（追加）** と付けた。
保存するのは設定と `rolls` だけで、点数・順位などの派生値は保存しない（憲章 II、FR-017）。

## Firestore

### `events/{eventId}`

| フィールド | 型 | 内容と制約 |
|---|---|---|
| `name` | string | イベント名。1〜40 文字 |
| `date` **（追加）** | string | イベント日。`YYYY-MM-DD` 形式（FR-001、R11） |
| `gameCount` | int | 今あるゲームの数。1〜10。追加で +1、最後のゲームの削除で −1（R14） |
| `lanes` **（追加）** | array<{ id: string, name: string }> | レーンの一覧。0〜10 本。`name` は 1〜10 文字（FR-004、R13）。投球のあるスコアの `scores.lane` が指しているレーンは削除できない。削除すると、そのレーンを指す `players.lane` と `scores.lane` は null にする（FR-004a） |
| `createdAt` | timestamp | 作成した日時。作成時は `request.time` と同じ値。変更できない |
| `writableUntil` | timestamp | 書き込み期限。イベント日の翌日の 23:59:59（日本時間）。作成から 400 日以内。変更できない（FR-036、R11） |

- `eventId` は Firestore の自動 ID（20 文字のランダムな値）。推測できない（憲章 VII）。
- 一覧の取得（list）は禁止する。`get` だけを許す。
- 削除は禁止する（FR-001a）。

### `events/{eventId}/players/{playerId}`

| フィールド | 型 | 内容と制約 |
|---|---|---|
| `name` | string | 名前。1〜20 文字 |
| `family` | string | 家族の名前。1〜20 文字。同じ文字列のメンバーは同じ家族になる（R13） |
| `lane` | string \| null | **次のゲームを作るときの**初期レーン（`lanes[].id`）。null は割り当て無し |
| `handicap` | int | **次のゲームを作るときの**初期ハンデ。0〜300 |
| `order` | int | **次のゲームを作るときの**、レーンの中の初期の投球順。0 以上 |

- メンバーの削除は、確認を挟んで行う（FR-009）。そのメンバーの `scores` もまとめて消す。投球がある場合は、
  記録も消えることを警告する（仕様のエッジケース）。

### `events/{eventId}/scores/{playerId}_{game}`

| フィールド | 型 | 内容と制約 |
|---|---|---|
| `playerId` | string | ドキュメント ID の前半と同じ |
| `game` | int | ゲームの番号。1 以上 `gameCount` 以下。ドキュメント ID の後半と同じ |
| `rolls` | array<int> | 投球ごとの倒したピン数。長さ 0〜21、各要素は 0〜10 の整数（ルールで確かめる）。並びの正しさはクライアントで確かめる（R12） |
| `lane` **（追加）** | string \| null | このゲームのレーン。null はこのゲームを投げない（欠席・休憩） |
| `order` **（追加）** | int | このゲームでの、レーンの中の投球順 |
| `handicap` **（追加）** | int | このゲームのハンデ。0〜300（FR-002a） |
| `updatedAt` | timestamp | 最後に書き込んだ日時。`request.time` と同じ値 |
| `updatedBy` **（追加）** | string | 最後に書き込んだ端末の匿名 uid。`request.auth.uid` と同じ値（R2） |

- **作る時期**（FR-005、FR-002a）:
  - ゲーム 1: メンバーを登録したときに、メンバーの初期値（`players.lane`・`players.order`・`players.handicap`）で作る。
  - ゲーム 2 以降: そのゲームの割り当てを幹事画面で初めて開いたとき、またはそのゲームを入力画面で初めて開いたときに、
    `ensureGameScores(game)` が作る。`lane`・`order`・`handicap` には、その時点の直前のゲームの値を入れる。
    こうすることで、ゲーム 1 の割り当てを後から直しても、ゲーム 2 の初期値に反映される。
  - ドキュメントがまだ無いゲームは「まだ始まっていない」と表示し、ランキングにも出さない。
- 途中で追加したメンバーは、ドキュメントが既にあるゲームのぶんだけ作る。ゲーム 1 では `players.*` の初期値、
  ゲーム 2 以降では `lane: null`（あとで幹事が割り当てる）。

### 関係

```text
events/{eventId}
├── lanes[]                       ← scores.lane / players.lane が id で指す
├── players/{playerId}            ← family（文字列）で家族にまとまる
└── scores/{playerId}_{game}      ← 1 メンバー × 1 ゲームに 1 つ
```

## 端末内（localStorage）

いずれもキーにイベント ID を含め、イベントごとに分ける。サーバーには送らない派生的な情報なので、
憲章 II には当たらない。

| キー | 中身 | 用途 |
|---|---|---|
| `bowling:{eventId}:outbox` | 操作の配列 `[{ opId, kind, docId, before, after, createdAt }]` | 送信待ちリスト（R1、R2） |
| `bowling:{eventId}:history` | `[{ docId, before, after }]`、最大 300 件 | 「1 つ戻す」の履歴（R3） |
| `bowling:{eventId}:lastWritten` | `{ [docId]: { rolls, at } }` | 上書きされたときの通知と復元（R2） |
| `bowling:{eventId}:lane` | `laneId` | この端末で最後に選んだレーン |
| `bowling:{eventId}:failed` | 操作の配列（outbox と同じ形） | 記録できなかった投球（期限切れ、ゲームの削除）の一覧 |

## 計算で求める値（保存しない）

`src/score/` の純粋関数で、`rolls` と割り当てから毎回計算する（憲章 III）。関数の決まりは
[contracts/score-module.md](contracts/score-module.md)。

| 値 | 求め方 |
|---|---|
| フレームの点・累計点・合計点 | `analyze(rolls)`（FR-018、FR-019） |
| 次に投げるフレーム・何投目・残りのピン | `nextRoll(rolls)`（FR-012、FR-016） |
| 記号（X、/、-、数字） | `frameMarks(frameIndex, frameRolls)`（FR-019） |
| ハンデ込みの点 | `analyze(rolls).total + handicap` |
| 個人・家族のランキング | `rankPlayers` / `rankFamilies` / `rankFamiliesOverall`（FR-022〜026） |
| 次に入力するメンバー | `nextPlayerInLane(entries, currentPlayerId)`（FR-014） |

## 状態の移り変わり

### スコア（1 メンバー × 1 ゲーム）

```text
未投球（rolls = []）
  → 投球中（nextRoll(rolls).done = false）
  → 終了（nextRoll(rolls).done = true）
```

- 1 つ戻す、または修正すると、前の状態に戻ることがある。
- `lane = null` のスコアは、ランキングにも家族の平均にも入れない。

### イベント

```text
編集できる（request.time < writableUntil）→ 閲覧だけ（期限を過ぎた）
```

- 戻ることはない（FR-036）。
