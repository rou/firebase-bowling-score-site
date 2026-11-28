# Quickstart: 通信を待つ操作で止まったままにしない

準備は 001 の [quickstart.md](../001-bowling-score-sharing/quickstart.md) と同じ（`npm install`、Java、Firebase CLI）。

## 自動のテスト

```bash
npm run test:unit    # tests/unit/deadline.test.js を含む
npm run test:rules   # ルールは変えないが、壊していないことを確かめる
npx firebase emulators:exec --only firestore,auth --project demo-bowling \
  "npx playwright test connection-wait --project=iphone-se"
npm run test:e2e     # 001 の画面のテストがすべて通ること（SC-104）
```

## 手で確かめる

### 1. Emulator を起動し忘れた（認証が済まない）

1. Emulator を起動せずに `npm run dev` で開発サーバーだけを動かし、http://127.0.0.1:5173 を開く。
2. イベント名を入れて「イベントを作る」を押す。
3. **期待**: 1 秒以内に「通信を待っています…」。10 秒ほどで「通信できないため作れませんでした。…」に変わり、ボタンがまた押せる。入力は残っている。
4. 別のターミナルで `npm run emulators` を起動し、準備ができたらもう一度押す（ページは読み込み直さない）。
5. **期待**: 認証のやり直し（最大 30 秒の間隔）が済んだあとなら、イベントが作られ、幹事画面に移る。

### 2. 途中で通信が切れた

1. `npm run emulators` と `npm run dev` を動かし、イベントを作って幹事画面を開く。
2. ブラウザの開発者ツールで通信を「オフライン」にし、メンバーを追加する。
3. **期待**: 「保存しています… 通信を待っています」の通知が出て、10 秒以内に「通信できないため保存できませんでした。…」に変わる。
   メンバーの一覧には出ない。入力欄の名前は残っている。
4. 通信を戻して 15 秒ほど待つ。**期待**: 待つのをやめたあとで保存が届いていれば、そのメンバーが一覧に出る（届いていなければ出ない）。
   出ていなければ「追加」をもう一度押す。**期待**: メンバーが 1 人だけになる。

### 3. 投球の入力は変わらない

001 の quickstart の「オフラインで入力して自動で同期」の手順を行い、これまでどおり動くことを確かめる（FR-108）。
