# Quickstart: すばやく続けて入力しても、投球を取りこぼさないことを確かめる

前提: `npm install` 済み。Java（Emulator 用）がある。`npm run dev` を動かしていてもよい（画面のテストは別のポートを使う）。

## 1. ユニットテスト

```bash
npm run test:unit
```

`tests/unit/outbox.test.js` のつなぎの表示のテスト（始まり・終わり・優先・30 秒）が通る。直す前は、新しいテストが落ちる（`displayFor` が無い、など）。

## 2. 隙間を突く画面のテスト（FR-1113）

```bash
npx firebase emulators:exec --only firestore,auth --project demo-bowling "npx playwright test rapid-input"
```

期待: すべて通る。直す前の main では、「7 → 2」が `[2]` になり、「5 → /」で 3 投目に進まずに落ちる。

## 3. 繰り返し（SC-1102）

```bash
npx firebase emulators:exec --only firestore,auth --project demo-bowling \
  "npx playwright test input-lane mark-icons --project=iphone-se --project=ipad-portrait --project=ipad-landscape --repeat-each=24"
```

期待: `input-lane` と `mark-icons` のそれぞれのテストが 72 回ずつ動き、失敗が 0。`playwright.config.js` に `retries` は無い。

## 4. 全体と所要時間（SC-1104・SC-1105）

```bash
npm run test:rules
time npm run test:e2e
```

期待: すべて通る。所要時間と件数（通過・失敗・スキップ）を impl-loop の記録と PR に書く。直す前は 482 秒、241 件通過・1 件失敗・2 件スキップ。

## 5. 手での確かめ（任意）

`npm run emulators` と `npm run dev` を動かし、レーンの入力画面でキーボードの数字をすばやく続けて押す。スコア表の投球が戻らず、押した数だけ進む。
「1 つ戻す」と、別のタブからの同じ人の入力（「ほかの端末の入力で置き換わりました」の通知）が、これまでどおり働く。
