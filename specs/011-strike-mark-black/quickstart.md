# Quickstart: ストライクの絵を記録用紙の形にし、黒で示す（確かめ方）

**Feature**: [spec.md](./spec.md) | 準備とコマンドは 001 の [quickstart.md](../001-bowling-score-sharing/quickstart.md)。

## 自動のテスト

```bash
npm run test:unit
npm run test:rules
npm run test:e2e
```

- `tests/e2e/mark-icons.spec.js` の形と色の確かめ（research.md の R1004）と、既存のテストがすべて通る（SC-1001〜SC-1004）。
- 一部だけ: `npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test mark-icons --project=w360"`

## 手での確認

`npm run emulators` と `npm run dev` を動かし、ブラウザの開発ツールで幅 360px・iPhone SE にする。ライトとダークの両方で見る。

| # | 操作 | 期待 | 対応 |
|---|---|---|---|
| 1 | ストライク・スペアの入ったゲームを閲覧 | ストライクのマスが左右の三角（外枠なし）、スペアは三角のまま。どちらも数字と同じ黒 | FR-1001〜FR-1003 |
| 2 | 表の下の凡例 | 絵と `-` が凡例の文字と同じ色 | FR-1004 |
| 3 | 入力画面で 1 投目・2 投目 | 兼ねたボタンが 0〜9 と同じ見た目で、新しいストライクの絵（2 投目はスペアの絵）と名前 | FR-1004a |
| 4 | 全員終わったゲームで入力画面 | 兼ねたボタンがほかと同じ押せない見た目 | FR-1004a |
| 5 | ダークに切り替える | 絵が明るい文字の色で、背景と見分けられる | FR-1005 |
| 6 | 10 フレーム目がストライク 3 つ | 3 つの絵がマスに収まる | FR-1006 |
