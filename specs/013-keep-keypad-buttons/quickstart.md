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

開発サーバー（`vite.config.js` の `server.host`）と Emulator（`firebase.json` の `emulators`）は `127.0.0.1` だけで待ち受け、
アプリも `127.0.0.1` の Emulator につなぐ（`src/firebase.js`）。そのため、同じネットワークのスマホから開発機の LAN のアドレスを
開いても、つながらない（この機能では設定を変えない）。次のどちらかで確かめる。

- **開発機の上のシミュレーター**: `npm run emulators` と `npm run dev` を動かし、開発機の iOS シミュレーター（Xcode）の Safari で
  `http://127.0.0.1:5173/` を開く（シミュレーターは開発機と同じ `127.0.0.1` を使う）。ポインターで押したまま待ってから離す。
- **本物の端末**: README の「自分の Firebase プロジェクトで動かす」に従ってデプロイした版（`https://<プロジェクト ID>.web.app/`）を、
  スマホかタブレットで開く（デプロイは外に公開する操作なので、行う人が決める。001 の T073）。

1. 上のどちらかで入力画面を開く。
2. 別の端末（またはブラウザーのタブ）でも同じレーンの入力画面を開き、交互にすばやく入力する。
3. 指で押したまま少し待ってから離す、を何度か繰り返し、そのたびに押した投球がスコア表に入ることを確かめる。
4. 入力パッドの見た目（並び、絵、名前、押せないボタンの薄さ、押したときの沈み）が、前と変わらないことを、ライトとダークで確かめる。
5. 押したまま指をボタンの外へずらして離すと、記録されないこと（今と同じ）を確かめる。
