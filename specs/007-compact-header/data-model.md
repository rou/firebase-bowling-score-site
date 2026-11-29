# Data Model: 上部の表示を整理する

**Feature**: [spec.md](./spec.md)

保存するデータは変えない（画面の並べ方だけの変更）。

- Firestore: 変更なし（001 の [data-model.md](../001-bowling-score-sharing/data-model.md) のまま）。
- localStorage: 変更なし。
- 画面の状態: フッターは、ルートの情報（画面の名前とイベントの ID。`src/router.js` の `parseHash` が返すもの）だけから
  作る。新しい状態を持たない（research.md の R601）。
