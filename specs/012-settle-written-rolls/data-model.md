# Data Model: すばやく続けて入力しても、投球を取りこぼさない

Firestore のドキュメントと、`localStorage` に保存するもの（送信待ちリスト `bowling:<eventId>:outbox`、記録できなかった投球
`:failed`、最後に書けた値 `:lastWritten`、「1 つ戻す」の履歴 `:history`）は**変えない**（001 の data-model.md のまま）。

## つなぎの表示（メモリだけ。新しい）

送信待ちリスト（`createOutbox`）の中に、docId ごとに 1 つ持つ。保存しない（再読み込みで消え、サーバーの値で出す。FR-1108）。

| 項目 | 型 | 意味 |
|---|---|---|
| キー | `string`（`<playerId>_<game>`） | スコアのドキュメントの ID |
| `rolls` | `number[]` | この端末が最後に書けた値（送り終えたが、まだサーバーから届いていない） |
| `base` | `number` | この書き込みが置き換えたサーバーの版（書く前の `updatedAt` をマイクロ秒の数にしたもの）。これより新しい版の更新が届いたら終える |
| `timer` | タイマーの ID | 30 秒で終えるためのもの（置き換えるたびにかけ直す） |

### 移り変わり

```text
（無し）
  └─ send が written（latestSeen ≦ base）→ 置く { rolls: after, base }
置いてある
  ├─ send が written（latestSeen ≦ base）→ rolls と base を置き換える。タイマーをかけ直す
  ├─ send が written（latestSeen > base）→ 終える（この書き込みか、その後の更新がもう届いた）
  ├─ observe(版 > base)                  → 終える
  ├─ observe(版 = base、値が rolls と同じ) → 終える（同じミリ秒。research.md の R1104）
  ├─ observe(それ以外)                    → そのまま（遅れて届いた前の更新）
  └─ 30 秒たった                          → 終える
```

`rejected`・`undo-conflict` では変えない。終えるたびに `notify()` する（置くときの `notify()` は、op を外したときの 1 回にまとめる）。

## 届いた版（メモリだけ。新しい）

送信待ちリストの中に、docId ごとに、届いた確定した更新のいちばん新しい版（`latestSeen`）を持つ。保存しない。送信の成功のとき、
この書き込みか、その後の更新がもう届いていたかを見分けるのに使う。

## 表示に使う値の順番

| 優先 | 値 | 「送信待ち」と出すか |
|---|---|---|
| 1 | 送信待ちのうち、そのドキュメントのいちばん新しい `after` | 出す（今と同じ） |
| 2 | つなぎの表示の `rolls` | 出さない（FR-1106） |
| 3 | 監視で届いたサーバーの `rolls` | 出さない |
