# ボウリングスコア共有アプリ

複数の家族でボウリングに行くときに、スコアを入力・共有する Web アプリです。
会場のスコアが手書きでも、点数の計算とランキングの集計をこのアプリが行います。

> **開発の状況**: 機能はすべて実装し、自動のテスト（ユニット・セキュリティルール・画面）は通っています。
> 本物のスマホとタブレットでの確認はまだです。だれでも自分の Firebase プロジェクトにデプロイして使えます
> （[自分の Firebase プロジェクトで動かす](#自分の-firebase-プロジェクトで動かす)）。

## できること

- **イベントの作成と共有**: 幹事がメンバー・家族・レーン・ハンデを登録し、参加用の URL と QR コードを配ります。
  レーン数が当日に決まっても、その場で割り当てを変えられます。
- **レーンでの入力**: 大きなボタン（0〜9、X / /、1 つ戻す）で、1 投を 1 タップで入力します。
  ありえないピン数のボタンは押せず、フレームが終わると自動で次の人に移ります。
- **スコア表**: 各自のスマホで、全員のスコア（フレームごとの記号と累計点）を見られます。
- **ランキング**: ゲームごとの個人と家族別、通算の家族別のランキングを、ハンデ込みで見られます。
  ほかのレーンの入力も、数秒で反映されます。
- **オフライン**: 電波が切れても入力を続けられ、通信が戻ると自動で同期します。
- **ログイン不要**: アカウントの登録は要りません。参加用 URL を知っている人だけが見られます。

対象外: 機械式スコアとの連携、アカウント登録、決済、複数イベントの履歴の分析。

## 技術構成

| 項目 | 使うもの |
|---|---|
| ホスティング | Firebase Hosting |
| データ | Cloud Firestore（オフラインキャッシュを有効にする） |
| 認証 | Firebase 匿名認証 |
| フロント | 素の JavaScript と ES Modules（UI フレームワークは使わない）、ビルドは Vite |
| テスト | Vitest（スコア計算）、Firebase Emulator と `@firebase/rules-unit-testing`（セキュリティルール）、Playwright（画面） |

Firebase の無料の Spark プランの範囲で動かします。

## ドキュメント

| ファイル | 内容 |
|---|---|
| [憲章](.specify/memory/constitution.md) | このプロジェクトで守る原則 |
| [仕様](specs/001-bowling-score-sharing/spec.md) | ユーザーストーリー、要件、成功の基準 |
| [実装計画](specs/001-bowling-score-sharing/plan.md) | 技術構成とソースの構成 |
| [設計の決定](specs/001-bowling-score-sharing/research.md) | 決めたことと、その理由 |
| [データモデル](specs/001-bowling-score-sharing/data-model.md) | Firestore のデータの形 |
| [契約](specs/001-bowling-score-sharing/contracts/) | 計算モジュール、セキュリティルール、画面の決まり |
| [タスク](specs/001-bowling-score-sharing/tasks.md) | 実装のタスクの一覧 |
| [動作確認の手順](specs/001-bowling-score-sharing/quickstart.md) | テストと手動での確認の手順 |
| [試作版](prototype/bowling.html) | 1 つの HTML で動く試作版。計算と入力画面の元になったもの |

仕様と計画は [Spec Kit](https://github.com/github/spec-kit) で作っています。

## 開発

### 必要なもの

- Node.js
- Java 21 以上（Firebase Emulator を動かすため）
- Firebase のアカウントとプロジェクトは、開発とテストには要りません（Emulator の `demo-bowling` だけを使います）。
  自分の環境に公開するときだけ必要です

### 準備

```bash
npm install
npx playwright install webkit
```

### よく使うコマンド

```bash
npm run emulators    # Emulator を起動する（Firestore: 8280、Auth: 9199）
npm run dev          # 開発サーバーを起動する（http://127.0.0.1:5173、Emulator につなぐ）
npm run test:unit    # スコア計算などのユニットテスト
npm run test:rules   # セキュリティルールのテスト（Emulator で動く）
npm run test:e2e     # 画面のテスト（iPhone SE、iPad 縦、iPad 横、幅 360px・768px）
npm run build        # dist/ にビルドする
```

`npm run build` は公開用のビルドなので、自分のプロジェクトの接続の設定が無いと止まります（下の「2. デプロイする」）。

## 自分の Firebase プロジェクトで動かす

このリポジトリには、特定の人のデプロイ先は入っていません。使う人がそれぞれ、自分の Firebase プロジェクトを用意して
デプロイします。デプロイ先の指定（`.firebaserc`）と接続の設定（`.env.production.local`）は手元だけに置き、
リポジトリの管理の対象から外してあります。

### 1. Firebase プロジェクトを用意する（初回だけ）

1. [Firebase コンソール](https://console.firebase.google.com/)でプロジェクトを作ります。プランは無料の Spark のままにします。
2. 「Authentication」を開いて「始める」を押し、「ログイン方法」で「匿名」を有効にします。
   「始める」を押していないプロジェクトでは、匿名ログインが使えません（アプリを開くと「アプリの設定に問題があるため
   保存できません」と出ます）。
3. 「Firestore Database」を作ります。ロケーションは `asia-northeast1`（東京）などを選びます。あとから変えられません。
4. 「プロジェクトの設定」→「マイアプリ」でウェブアプリを登録します。表示された値のうち 4 つを、
   プロジェクトの直下の `.env.production.local` に書きます（雛形は `.env.example`）。

   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=<プロジェクトID>.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=<プロジェクトID>
   VITE_FIREBASE_APP_ID=...
   ```

   これらはブラウザに配られる値で、秘密ではありません。ただしプロジェクトごとの値なので、コミットしません。
   `VITE_USE_EMULATOR` は書きません（書くと、公開用のビルドが止まります）。4 つとも、同じプロジェクトの同じウェブアプリの
   画面から写します。
5. API キーの制限は、しなくても動きます（Firebase の既定）。Google Cloud の「API とサービス」→「認証情報」で制限する
   ときは、次を許します。足りないと、アプリを開いたときに「アプリの設定に問題があるため保存できません」と出ます。
   - アプリケーションの制限（HTTP リファラー）: デプロイ先のドメイン（`https://<サイト>.web.app/*`、
     `https://<サイト>.firebaseapp.com/*`、独自のドメインがあればそれ）。開発サーバーはつねに Emulator につなぐので要りません。
   - API の制限: Identity Toolkit API（端末の識別）、Token Service API（識別の更新）、Cloud Firestore API（読み書き）
6. 「Authentication」→「設定」→「承認済みドメイン」は、匿名ログインではふつう確かめられませんが、デプロイ先のドメイン
   （`<サイト>.web.app` と `<サイト>.firebaseapp.com`）があることを見ておきます（Firebase Hosting のドメインは初めから入っています）。

### 2. デプロイする

```bash
npx firebase login
npx firebase use --add          # 自分のプロジェクトを選び、別名（例: prod）を付ける。.firebaserc は手元だけに作られる
npx firebase deploy --only hosting,firestore:rules
```

`firebase deploy` は、公開の前に自動で `npm run build` を動かします（`firebase.json` の `predeploy`）。
ビルドは、次の場合に理由を出して止まり、何も公開されません。

- `.env.production.local` の 4 つの値のどれかが無い
- `VITE_USE_EMULATOR=1` が残っている（`.env.local` に書いた場合も含む）
- `VITE_FIREBASE_PROJECT_ID` が `demo-` で始まる（Emulator 専用の値のまま）
- デプロイ先のプロジェクトと `VITE_FIREBASE_PROJECT_ID` が違う
- 環境変数 `NODE_ENV=development` が設定されている（開発用のビルドになり、Emulator につないでしまう）

デプロイ先を指定しないまま `firebase deploy` を動かすと、どこにも公開されずに止まります。

### 3. 公開されたことを確かめる

`firebase deploy` の最後に表示される `Hosting URL` を開き、イベントを作ります（サイトの名前はプロジェクト ID と
違うことがあるので、ID から URL を組み立てず、表示されたものを使います）。参加用の URL を別の端末で開き、
投球を入力すると数秒で反映されることを確かめます。

### 識別に失敗したとき

アプリは、開いた端末を匿名で識別します。Firebase の設定に誤りがあって識別できないと、画面の上の帯に
「⚠ アプリの設定に問題があるため保存できません」と出て、アプリは識別をやり直しません。設定を直してから
「読み込み直す」を押します。帯の「詳しく」を開くと、確かめる所とエラーのコードが出ます。

ブラウザの開発者ツールで見るときは、「ネットワーク」で `accounts:signUp` の要求を選び、レスポンスの本文の
`error.message` を見ます。

| エラーのコード（`error.message`） | 直し方 |
|---|---|
| `auth/configuration-not-found`（`CONFIGURATION_NOT_FOUND`） | 「Authentication」を開いて「始める」を押し、「ログイン方法」で「匿名」を有効にする |
| `auth/admin-restricted-operation`（`ADMIN_ONLY_OPERATION`）、`auth/operation-not-allowed` | 「Authentication」→「ログイン方法」で「匿名」を有効にする |
| `auth/invalid-api-key`、`auth/api-key-not-valid...`（`API key not valid...`） | 接続の設定の `VITE_FIREBASE_API_KEY` を確かめ、4 つの値が同じプロジェクトのものかを見て、デプロイし直す |
| `auth/requests-from-referer-...-are-blocked.`（`Requests from referer ... are blocked.`） | API キーの HTTP リファラーの制限に、デプロイ先のドメインを足す（上の 1 の 5） |
| `auth/requests-to-this-api-...-are-blocked.`、`auth/identity-toolkit-api-has-not-been-used...` | API キーの API の制限に Identity Toolkit API などを足す。API が無効なら有効にする（上の 1 の 5） |
| `auth/unauthorized-domain` | 「承認済みドメイン」にデプロイ先のドメインを足す（上の 1 の 6） |

`auth/network-request-failed`（通信できない）や `auth/too-many-requests`（要求が多すぎる）は、設定の誤りではありません。
アプリは裏でやり直し、通信が戻れば識別します。表に無いコードのときも、アプリはやり直し続けますが、同じ失敗が 3 回続くと
帯に「⚠ 端末を識別できていないため保存できません」とコードが出ます。

### プロジェクトを複数使い分ける

試し用と本番用など、プロジェクトを複数持つときは、`npx firebase use --add` でそれぞれに別名を付けます。
切り替えるときは、次の 2 つを行います。

1. `npx firebase use <別名>` を実行する（または `npx firebase deploy -P <別名> ...` で指定する）
2. `.env.production.local` を、そのプロジェクトの値に書き換える

2 を忘れると、デプロイ先と接続の設定が違うので、ビルドが止まります。

### 以前から clone している人へ

`.firebaserc` は、以前はリポジトリで管理していました（中身は Emulator 用の `demo-bowling` だけ）。
この変更を取り込むと手元の `.firebaserc` は消えますが、開発とテストには要りません。手で書き足していた場合は、
取り込みが止まります。そのときは、退かしてから取り込み、元に戻すか `npx firebase use --add` で指定し直してください。

```bash
mv .firebaserc .firebaserc.bak && git pull && mv .firebaserc.bak .firebaserc
```

## ライセンス

[MIT License](LICENSE)（Copyright (c) 2026 rou）。

公開用のビルド（`dist/`）には、依存ライブラリが含まれます（Firebase SDK は Apache-2.0、`qrcode-generator` は MIT など）。
その著作権とライセンスの表示は、ビルドで `dist/third-party-licenses.md` と、JavaScript の中の `@license` コメントに残します。
Apache-2.0 の全文は `dist/licenses/Apache-2.0.txt` に入ります（元は `public/licenses/Apache-2.0.txt`）。
自分の環境に公開するときも、これらを消さないでください。
