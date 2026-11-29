# Data Model: 匿名認証の設定の誤りでやり直し続けず、理由を伝える

## Firestore と localStorage

**変更なし**。001 の [data-model.md](../001-bowling-score-sharing/data-model.md) のまま。フィールドも、セキュリティルールも、
送信待ちリスト（`localStorage`）の形も変えない。

## 識別の状態（端末のメモリの中だけ）

`src/data/auth-status.js` が持つ。保存しない（ページを読み込み直すと、初めの状態に戻る。spec の FR-402）。

| 項目 | 型 | 意味 |
|---|---|---|
| `phase` | `'signing-in' \| 'ready' \| 'config-error' \| 'unknown-error'` | 識別の状態 |
| `code` | `string \| null` | 最後の失敗のコード（`auth/...`）。`ready` では `null` |
| `cause` | `'anonymous-disabled' \| 'auth-not-started' \| 'api-key' \| 'api-key-restricted' \| 'domain' \| null` | 設定の誤りのとき、確かめる所（research.md の R402）。それ以外は `null` |
| `failures` | `number` | 同じコードの分からない失敗が続いた回数（R404） |

### 移り変わり

```text
signing-in ──成功──────────────────────────────▶ ready
signing-in ──設定の誤り────────────────────────▶ config-error（やり直さない。読み込み直すまで出たまま）
signing-in ──一時的な失敗──────────────────────▶ signing-in（failures = 0、間隔を伸ばしてやり直す）
signing-in ──分からない失敗（同じコードで 3 回目）▶ unknown-error（やり直しは続ける）
unknown-error ──成功──────────────────────────▶ ready（表示を消す）
unknown-error ──設定の誤り────────────────────▶ config-error
unknown-error ──一時的な失敗・別のコード───────▶ signing-in（failures を数え直す）
ready ──識別が失われた（lost）──────────────────▶ signing-in（間隔を 1 秒に戻し、やり直す）
```

- 保存済みの識別がある端末は、初めから `ready` になる（`onAuthStateChanged` が利用者を返す）。
- `ready` から移るのは、識別が失われたとき（`onAuthStateChanged` が `null` を知らせたとき）だけで、`signing-in` に戻る。
  このアプリは自分で識別を捨てない（`signOut` を呼ばない）が、セッションが無効になったり、別のタブでサイトのデータが
  消されたりすると起きる。
