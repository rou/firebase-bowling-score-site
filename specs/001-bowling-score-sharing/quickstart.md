# Quickstart: 動作確認の手順

実装したあとに、この機能が動くことを確かめる手順。データの形は [data-model.md](data-model.md)、
ルールは [contracts/firestore-rules.md](contracts/firestore-rules.md)、画面は
[contracts/ui-screens.md](contracts/ui-screens.md) を参照。

## 前提

- Node.js（確認時点で v26.4.0）
- Java 21 以上（Firebase Emulator が必要とする）。2026-11-28 の確認では OpenJDK 24.0.2 で、満たしている
- Firebase CLI は devDependency（`firebase-tools` 15.37.0）として入るので、別途入れなくてよい
- Playwright の `iPhone SE` は幅 320px（360px より狭い）。幅 360px と 768px は、別のプロジェクト（`w360`・`w768`）で確かめる
- Firebase プロジェクト（Spark プラン）で、Firestore と匿名認証を有効にしてあること
  （本番環境で確かめる場合のみ必要）

## 準備

```bash
npm install
npx playwright install webkit
```

## 1. スコア計算のユニットテスト（憲章 III、SC-007）

```bash
npm run test:unit        # vitest run tests/unit
```

**期待する結果**: [contracts/score-module.md](contracts/score-module.md) の必須のテストケースがすべて通る。

## 2. セキュリティルールのテスト（憲章 VII）

```bash
npm run test:rules       # firebase emulators:exec --only firestore "vitest run --project rules"
```

**期待する結果**: ルールの表の各行について、許可のテストと拒否のテストがすべて通る。

## 3. 画面のテスト（憲章 I・VIII、FR-020、SC-008）

```bash
npm run test:e2e         # firebase emulators:exec の中で playwright test を動かす（Vite の開発サーバーと本番ビルドは Playwright が立てる）
```

Playwright のプロジェクトは `iphone-se`（幅 320px）、`ipad-portrait`、`ipad-landscape` の 3 つ。レイアウトのテストだけは、
幅 360px の `w360` と幅 768px の `w768` でも動かす。

Emulator のポートは、Firestore が 8280（WebSocket は 9250）、Auth が 9199（`firebase.json`）。開発に使った Mac では、
初期値の 9099 を別のアプリが使っていたため変えた。
次のシナリオを、ライトとダークの両方のテーマで確かめる。

| シナリオ | 期待する結果 |
|---|---|
| イベントを作り、メンバー 10 人・3 家族・2 レーンを登録する | 参加画面に QR コードと URL が出る（ストーリー 1） |
| 入力画面で 1 レーン分の 1 ゲームを入力する | 押せないボタンが `disabled` になる。フレームの後で自動で次の人に移る。合計点が期待値と一致する（ストーリー 2） |
| 別の画面（閲覧画面）を開いておく | 入力から 5 秒以内に閲覧画面が更新される（SC-005） |
| 幅 360px と `iphone-se` で閲覧画面を開く | ページ全体が横にずれない。名前と合計が見えたまま、表の横スクロールで 10 フレームが読める（SC-008） |
| `ipad-landscape` で入力画面を開く | 左にスコア表と入力パッド、右にランキングが並ぶ |
| 入力画面で `context.setOffline(true)` にして 3 投入力し、再読み込みしてから `setOffline(false)` にする | 入力が消えない。「送信待ち」が出て、通信が戻ると消え、閲覧画面に反映される（ストーリー 5、SC-006） |
| 2 つの端末（ブラウザコンテキスト）から同じスコアを書く | 上書きされた側に通知が出て、「元に戻す」で戻せる（FR-031） |
| 最後のゲームに投球があるとき | 「最後のゲームを削除」が押せず、理由が出る（FR-006a） |

## 4. 手で確かめること（品質ゲート）

本物の iPhone と iPad で、次を確かめる。

- 機内モードのオン・オフで、オフラインでの入力と自動の同期ができる。
- 暗い会場と明るい会場を想定して、ライトとダークの両方で読める。

## 5. デプロイ（本番）

### 準備（初回だけ）

1. Firebase コンソールでプロジェクトを作る（Spark プランのまま）。
2. 「Authentication」で、ログイン方法の「匿名」を有効にする。
3. 「Firestore Database」を作る（ロケーションは `asia-northeast1` など）。
4. 「プロジェクトの設定」→「マイアプリ」でウェブアプリを登録し、表示された設定の値を、ビルドのときの環境変数に入れる。
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`

   Vite はプロジェクト直下の環境変数ファイル（`.env.production.local` など）も読む。このファイルは `.gitignore` で
   除外されている。Firebase のウェブ用の設定値は公開されても問題のない値だが、プロジェクトごとの値なのでコミットしない。
5. `.firebaserc` の `demo-bowling` を、作ったプロジェクトの ID に書き換える（`demo-` で始まる ID のままだと、
   Emulator 専用になる）。

### デプロイ

```bash
npm run build
npx firebase login
npx firebase deploy --only hosting,firestore:rules
```

デプロイは外に公開する操作なので、実行の前に確認する。
