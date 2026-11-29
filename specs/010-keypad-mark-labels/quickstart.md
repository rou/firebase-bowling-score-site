# Quickstart: ストライク・スペアを、絵と名前でわかるようにする（確かめ方）

**Feature**: [spec.md](./spec.md) | 準備とコマンドは 001 の [quickstart.md](../001-bowling-score-sharing/quickstart.md)。

## 自動のテスト

```bash
npm run test:unit
npm run test:rules
npm run test:e2e
```

- 新しい `tests/unit/mark-icon.test.js`（`markKind` の表）と `tests/e2e/mark-icons.spec.js`（research.md の R906）、確かめ方を直した
  既存のテストが、すべて通る（SC-901〜SC-905）。
- 一部だけ: `npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test mark-icons --project=w360"`
- `innerHTML` を新しく使っていない: `grep -rn "innerHTML" src` が `src/ui/components/qr.js` の 1 か所だけ。

## 手での確認

`npm run emulators` と `npm run dev` を動かし、ブラウザの開発ツールで幅 360px・iPhone SE にする。ライトとダークの両方で見る。

| # | 操作 | 期待 | 対応 |
|---|---|---|---|
| 1 | 入力画面で 1 投目 | 兼ねたボタンに星の絵と「ストライク」が 2 段で、枠の中に収まる | FR-902・FR-910 |
| 2 | 7 を押す | 三角の絵と「スペア」になる | FR-903 |
| 3 | 全員終わったゲーム・編集期間の終わったイベントで入力画面 | 星と「ストライク」が押せない見た目 | FR-904 |
| 4 | ストライク・スペアの入ったゲームを閲覧 | マスが絵になり、表の下に凡例が 1 つ。読み上げ（VoiceOver）で「ストライク」「スペア」と読む | FR-907〜FR-909 |
| 5 | ダークに切り替える | 絵と名前が背景と見分けられる | FR-911 |
