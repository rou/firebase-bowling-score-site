# Quickstart: 幹事画面に「null」という文字が出ないようにする（確かめ方）

**Feature**: [spec.md](./spec.md) | 準備とコマンドは 001 の [quickstart.md](../001-bowling-score-sharing/quickstart.md)。

## 自動のテスト

```bash
npm run test:unit
npm run test:rules
npm run test:e2e
```

- 新しい `tests/unit/dom-children.test.js`（research.md の R804）と `tests/e2e/no-null-text.spec.js`（R805）、既存のテストが
  すべて通る（SC-803）。
- 一部だけ: `npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test no-null-text --project=iphone-se"`
- 置き換えの漏れ: `grep -rn "replaceChildren(" src` が、`src/ui/dom.js` の中と `src/router.js` の引数の無い 1 か所だけ（SC-804）。

## 手での確認

`npm run emulators` と `npm run dev` を動かし、ブラウザの開発ツールで幅 360px にする。

| # | 操作 | 期待 | 対応 |
|---|---|---|---|
| 1 | トップでイベントを作り、メンバーを入れずに幹事画面を開く | 「イベント」の見出しの上と、「メンバー」と「レーン」の間に `null` が無い | FR-801・SC-801 |
| 2 | 1 の画面で、家族を付けてメンバーを 1 人追加する | 「家族」の欄が出て、`null` は無い | FR-802 |
| 3 | 閲覧・入力・参加用 QR の画面を開き、最後までスクロールする | どこにも `null`・`undefined` が無い。フッターと状態の帯もこれまでどおり | FR-804・SC-802 |
| 4 | 幹事画面でイベント名を打っている途中に、別の端末でメンバーを足す | 打っている値が残る（描き直しの扱いが変わらない） | Edge Cases |
