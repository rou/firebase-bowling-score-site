# Data Model: すばやく続けて入力しても、投球を取りこぼさない

Firestore のドキュメントと、`localStorage` に保存するもの（送信待ちリスト `bowling:<eventId>:outbox`、記録できなかった投球
`:failed`、最後に書けた値 `:lastWritten`、「1 つ戻す」の履歴 `:history`）は**変えない**（001 の data-model.md のまま）。

## つなぎの表示（メモリだけ。新しい）

送信待ちリスト（`createOutbox`）の中に、docId ごとに 1 つ持つ。保存しない（再読み込みで消え、サーバーの値で出す。FR-1108）。

| 項目 | 型 | 意味 |
|---|---|---|
| キー | `string`（`<playerId>_<game>`） | スコアのドキュメントの ID |
| `rolls` | `number[]` | この端末が最後に書けた値（送り終えたが、まだサーバーから届いていない） |
| `earlier` | `number[][]` | つなぎの表示が続いている間に、この端末が前に書けた値（遅れて届いても終えない値） |
| `timer` | タイマーの ID | 30 秒で終えるためのもの（置き換えるたびにかけ直す） |

### 移り変わり

```text
（無し）
  └─ send が written（serverRolls が after と違う）→ 置く { rolls: after, earlier: [] }
置いてある
  ├─ send が written（serverRolls が after と違う）→ earlier に前の rolls を足し、rolls を after に置き換える。タイマーをかけ直す
  ├─ send が written（serverRolls が after と同じ）→ 終える
  ├─ observe(rolls と同じ)                         → 終える
  ├─ observe(earlier のどれかと同じ)                → そのまま
  ├─ observe(どれとも違う)                          → 終える
  └─ 30 秒たった                                    → 終える
```

`rejected`・`undo-conflict` では変えない。終えるたびに `notify()` する（置くときの `notify()` は、op を外したときの 1 回にまとめる）。

## 表示に使う値の順番

| 優先 | 値 | 「送信待ち」と出すか |
|---|---|---|
| 1 | 送信待ちのうち、そのドキュメントのいちばん新しい `after` | 出す（今と同じ） |
| 2 | つなぎの表示の `rolls` | 出さない（FR-1106） |
| 3 | 監視で届いたサーバーの `rolls` | 出さない |
