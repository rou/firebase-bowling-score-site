# Data Model: 幹事画面に「null」という文字が出ないようにする

**Feature**: [spec.md](./spec.md)

保存するデータは変えない（画面の組み立て方だけの変更）。

- Firestore: 変更なし（001 の [data-model.md](../001-bowling-score-sharing/data-model.md) のまま）。
- localStorage: 変更なし。
- 画面の状態: 新しい状態を持たない。`setChildren()` は、渡された子から要素の中身を作るだけ（research.md の R802）。
