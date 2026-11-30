# Quickstart: 入力パッドのボタンを押している途中に描き直されても、入力を失わない

013（Issue #23）の確かめ方。準備は 001 の [quickstart.md](../001-bowling-score-sharing/quickstart.md)（`npm install`、Java）。

## 1. ユニットテスト

```bash
npm run test:unit
```

- `tests/unit/keypad.test.js`（`keypadState`。contracts/keypad.md の決まり。前の状態が残らないこと）が通る。
- 直す前に書いて、`keypadState` が無いので落ちることを確かめる。

## 2. 押している途中の描き直しのテスト（直す前に落ちる）

```bash
npx firebase emulators:exec --only firestore,auth --project demo-bowling \
  "npx playwright test keypad-redraw --project=iphone-se --project=ipad-portrait --project=ipad-landscape"
```

- 直す前: 押した投球が記録されずに落ちる（3 端末とも。research.md の R1206）。
- 直したあと: すべて通る。押したボタンが、描き直しの前後で同じ要素のまま。

## 3. 繰り返し（SC-1203）

```bash
npx firebase emulators:exec --only firestore,auth --project demo-bowling \
  "npx playwright test input-lane keypad-redraw --project=iphone-se --project=ipad-portrait --project=ipad-landscape --repeat-each=72"
```

- 失敗 0。件数と所要時間を `loop-log.md` に書く。`playwright.config.js` に `retries` が無いことを確かめる。

## 4. 全体

```bash
npm run test:unit && npm run test:rules && npm run test:e2e
```

- すべて通る（SC-1202）。全体の画面のテストの所要時間と件数を `loop-log.md` に書く（前は 8 分ほど）。

## 5. 手での確かめ（本物の端末）

1. `npm run emulators` と `npm run dev` を動かし、スマホかタブレットで入力画面を開く（同じネットワークの端末から）。
2. 別の端末（またはブラウザーのタブ）でも同じレーンの入力画面を開き、交互にすばやく入力する。
3. 指で押したまま少し待ってから離す、を何度か繰り返し、そのたびに押した投球がスコア表に入ることを確かめる。
4. 入力パッドの見た目（並び、絵、名前、押せないボタンの薄さ、押したときの沈み）が、前と変わらないことを、ライトとダークで確かめる。
5. 押したまま指をボタンの外へずらして離すと、記録されないこと（今と同じ）を確かめる。
